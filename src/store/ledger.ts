import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { todayKey } from '@/lib/dates';
import { DEFAULT_GOALS, DEFAULT_MODEL, MODELS } from '@/lib/types';
import type { Entry, Goals, ModelId } from '@/lib/types';

type LedgerState = {
  entries: Entry[];
  goals: Goals;
  model: ModelId;
  selectedDate: string;
  hydrated: boolean;
  addEntry(e: Entry): void;
  removeEntry(id: string): void;
  updateEntry(id: string, patch: Partial<Omit<Entry, 'id'>>): void;
  setGoals(g: Partial<Goals>): void;
  setModel(m: ModelId): void;
  selectDate(key: string): void;
  clearAll(): void;
};

type PersistedLedger = Pick<LedgerState, 'entries' | 'goals' | 'model'>;

export const useLedger = create<LedgerState>()(
  persist(
    (set) => ({
      entries: [],
      goals: DEFAULT_GOALS,
      model: DEFAULT_MODEL,
      selectedDate: todayKey(),
      hydrated: false,
      addEntry: (e) => set((s) => ({ entries: [...s.entries, e] })),
      removeEntry: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
      updateEntry: (id, patch) =>
        set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      setGoals: (g) => set((s) => ({ goals: { ...s.goals, ...g } })),
      setModel: (model) => set({ model }),
      selectDate: (key) => set({ selectedDate: key }),
      clearAll: () => set({ entries: [] }),
    }),
    {
      name: 'ate-ledger-v1',
      version: 3,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persisted, version) => {
        let state = persisted as Partial<PersistedLedger>;
        // v1 stored Claude model ids; anything no longer offered falls back to the default.
        if (version < 2 && !MODELS.some((m) => m.id === state.model)) {
          state = { ...state, model: DEFAULT_MODEL };
        }
        // v3 added fiber to goals. Keep the user's other targets and fill in the defaults.
        if (version < 3) {
          state = { ...state, goals: { ...DEFAULT_GOALS, ...state.goals } };
        }
        return state;
      },
      partialize: (s): PersistedLedger => ({ entries: s.entries, goals: s.goals, model: s.model }),
      // Runs once storage has been read, whether or not anything was stored.
      onRehydrateStorage: () => () => {
        useLedger.setState({ hydrated: true });
      },
    },
  ),
);

/** Entries for one day, oldest first. Derived in the hook so the selector returns stored objects only. */
export function useDayEntries(date: string): Entry[] {
  const entries = useLedger((s) => s.entries);
  return useMemo(
    () =>
      entries
        .filter((e) => e.date === date)
        .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [entries, date],
  );
}

export function useLoggedDays(): Set<string> {
  const entries = useLedger((s) => s.entries);
  return useMemo(() => new Set(entries.map((e) => e.date)), [entries]);
}

export function useEntry(id: string): Entry | undefined {
  return useLedger((s) => s.entries.find((e) => e.id === id));
}
