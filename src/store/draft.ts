import { create } from 'zustand';
import { analyzeMeal } from '@/lib/ai';
import { newId, scaleNutrients } from '@/lib/nutrition';
import { getApiKey } from '@/lib/secrets';
import { AnalysisError } from '@/lib/types';
import type { Entry, EntrySource, FoodItem, MealInput } from '@/lib/types';
import { useLedger } from '@/store/ledger';

type DraftStatus = 'idle' | 'analyzing' | 'ready' | 'error';

type DraftData = {
  status: DraftStatus;
  input: MealInput | null;
  source: EntrySource;
  title: string;
  items: FoodItem[];
  caveat: string | null;
  error: AnalysisError | null;
  addingItem: boolean;
  addItemError: string | null;
};

type DraftState = DraftData & {
  start(input: MealInput): Promise<void>;
  retry(): Promise<void>;
  addItemFromText(text: string): Promise<void>;
  setTitle(t: string): void;
  setServings(itemId: string, servings: number): void;
  removeItem(itemId: string): void;
  answerQuantity(itemId: string, optionIndex: number): void;
  toEntry(date: string): Entry;
  clear(): void;
};

const IDLE_DATA: DraftData = {
  status: 'idle',
  input: null,
  source: 'text',
  title: '',
  items: [],
  caveat: null,
  error: null,
  addingItem: false,
  addItemError: null,
};

const NO_KEY_MESSAGE = 'Add your DeepSeek API key in Settings to analyze meals.';

function isAbortError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
}

/**
 * Bumped by start() and clear(). A response that arrives under an older
 * generation belongs to a meal the user has already left, so it is dropped.
 */
let generation = 0;
let analysisController: AbortController | null = null;
let itemController: AbortController | null = null;

function asAnalysisError(error: unknown): AnalysisError {
  if (error instanceof AnalysisError) return error;
  return new AnalysisError('unknown', 'Something went wrong. Try again.');
}

function clampServings(servings: number): number {
  const rounded = Math.round(servings * 2) / 2;
  return Math.min(10, Math.max(0.5, rounded));
}

export const useDraft = create<DraftState>()((set, get) => ({
  ...IDLE_DATA,

  start: async (input) => {
    generation += 1;
    const gen = generation;
    analysisController?.abort();
    const controller = new AbortController();
    analysisController = controller;
    set({ ...IDLE_DATA, status: 'analyzing', input, source: input.imageBase64 ? 'photo' : 'text' });

    try {
      const apiKey = await getApiKey();
      if (!apiKey) throw new AnalysisError('no-key', NO_KEY_MESSAGE);
      const result = await analyzeMeal(input, {
        apiKey,
        model: useLedger.getState().model,
        signal: controller.signal,
      });
      if (gen !== generation) return;
      set({ status: 'ready', title: result.title, items: result.items, caveat: result.caveat });
    } catch (error) {
      if (gen !== generation || isAbortError(error)) return;
      set({ status: 'error', error: asAnalysisError(error) });
    }
  },

  retry: async () => {
    const { input } = get();
    if (input) await get().start(input);
  },

  addItemFromText: async (text) => {
    const trimmed = text.trim();
    if (!trimmed) return;

    const gen = generation;
    itemController?.abort();
    const controller = new AbortController();
    itemController = controller;
    set({ addingItem: true, addItemError: null });

    try {
      const apiKey = await getApiKey();
      if (!apiKey) throw new AnalysisError('no-key', NO_KEY_MESSAGE);
      const result = await analyzeMeal(
        { text: trimmed },
        { apiKey, model: useLedger.getState().model, signal: controller.signal },
      );
      if (gen !== generation) return;
      set((s) => ({ items: [...s.items, ...result.items], addingItem: false }));
    } catch (error) {
      if (gen !== generation || isAbortError(error)) return;
      set({ addingItem: false, addItemError: asAnalysisError(error).message });
    }
  },

  setTitle: (title) => set({ title }),

  setServings: (itemId, servings) =>
    set((s) => ({
      items: s.items.map((item) => (item.id === itemId ? { ...item, servings: clampServings(servings) } : item)),
    })),

  removeItem: (itemId) => set((s) => ({ items: s.items.filter((item) => item.id !== itemId) })),

  answerQuantity: (itemId, optionIndex) =>
    set((s) => ({
      items: s.items.map((item) => {
        const option = item.quantityQuestion?.options[optionIndex];
        if (item.id !== itemId || !option) return item;
        return {
          ...item,
          nutrients: scaleNutrients(item.nutrients, option.factor),
          grams: item.grams === null ? null : Math.round(item.grams * option.factor),
          portion: option.label,
          servings: 1,
          quantityQuestion: null,
        };
      }),
    })),

  toEntry: (date) => {
    const { input, source, title, items } = get();
    return {
      id: newId(),
      createdAt: new Date().toISOString(),
      date,
      title: title.trim() || 'Meal',
      source,
      note: input?.text?.trim() || undefined,
      thumbnail: input?.thumbnail,
      items,
    };
  },

  clear: () => {
    generation += 1;
    analysisController?.abort();
    itemController?.abort();
    analysisController = null;
    itemController = null;
    set({ ...IDLE_DATA });
  },
}));
