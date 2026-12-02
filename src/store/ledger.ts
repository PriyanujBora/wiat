import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { todayKey } from '@/lib/dates';
import { removeLegacyApiKey } from '@/lib/legacyKey';
import { newId } from '@/lib/nutrition';
import { ledgerStorage, requestPersistentStorage } from '@/lib/webStorage';
import { DEFAULT_GOALS } from '@/lib/types';
import type { CatalogFood, Entry, Goals, Profile } from '@/lib/types';

/** Cloud backup for this install: the restore code and when the last copy was saved. */
export type BackupState = { code: string; lastSavedAt: string | null };

/** What a backup holds and a restore puts back. Thumbnails are not included. */
export type LedgerSnapshot = {
  entries: Entry[];
  goals: Goals;
  profile: Profile | null;
  onboardedAt: string | null;
};

type LedgerState = LedgerSnapshot & {
  backup: BackupState | null;
  selectedDate: string;
  hydrated: boolean;
  addEntry(e: Entry): void;
  removeEntry(id: string): void;
  updateEntry(id: string, patch: Partial<Omit<Entry, 'id'>>): void;
  /**
   * Copies a logged meal (same foods, same numbers, no AI call) onto `date`, logged
   * now. Returns the new entry's id, for Undo.
   */
  logAgain(sourceId: string, date: string): string | null;
  /** Logs a catalog food (a protein suggestion) as its own meal on `date`. Returns the id. */
  logCatalogFood(food: CatalogFood, date: string): string;
  setGoals(g: Partial<Goals>): void;
  /** Saves the profile and the targets worked out from it, and ends onboarding. */
  completeOnboarding(profile: Profile, goals: Goals): void;
  setBackup(backup: BackupState | null): void;
  /** Replaces meals, targets and profile with a restored backup. */
  restoreSnapshot(snapshot: LedgerSnapshot): void;
  selectDate(key: string): void;
  clearAll(): void;
};

type PersistedLedger = LedgerSnapshot & { backup: BackupState | null };

export const useLedger = create<LedgerState>()(
  persist(
    (set, get) => ({
      entries: [],
      goals: DEFAULT_GOALS,
      profile: null,
      onboardedAt: null,
      backup: null,
      selectedDate: todayKey(),
      hydrated: false,
      addEntry: (e) => {
        set((s) => ({ entries: [...s.entries, e] }));
        requestPersistentStorage();
      },
      removeEntry: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
      updateEntry: (id, patch) =>
        set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      logAgain: (sourceId, date) => {
        const source = get().entries.find((e) => e.id === sourceId);
        if (!source) return null;
        const id = newId();
        const copy: Entry = {
          ...source,
          id,
          date,
          createdAt: new Date().toISOString(),
          items: source.items.map((item) => ({ ...item, id: newId(), quantityQuestion: null })),
          flaggedAt: undefined,
        };
        get().addEntry(copy);
        return id;
      },
      logCatalogFood: (food, date) => {
        const id = newId();
        get().addEntry({
          id,
          createdAt: new Date().toISOString(),
          date,
          title: food.name,
          source: 'text',
          items: [
            {
              id: newId(),
              name: food.name,
              portion: food.portion,
              grams: food.grams,
              nutrients: food.nutrients,
              servings: 1,
              confidence: 'high',
              quantityQuestion: null,
            },
          ],
        });
        return id;
      },
      setGoals: (g) => set((s) => ({ goals: { ...s.goals, ...g } })),
      completeOnboarding: (profile, goals) =>
        set((s) => ({ profile, goals, onboardedAt: s.onboardedAt ?? new Date().toISOString() })),
      setBackup: (backup) => set({ backup }),
      restoreSnapshot: (snapshot) =>
        set({
          entries: snapshot.entries,
          goals: { ...DEFAULT_GOALS, ...snapshot.goals },
          profile: snapshot.profile,
          onboardedAt: snapshot.onboardedAt ?? new Date().toISOString(),
        }),
      selectDate: (key) => set({ selectedDate: key }),
      clearAll: () => set({ entries: [] }),
    }),
    {
      name: 'ate-ledger-v1',
      version: 5,
      storage: createJSONStorage(() => ledgerStorage),
      migrate: (persisted, version) => {
        let state = persisted as Partial<PersistedLedger>;
        // v3 added fiber to goals. Keep the user's other targets and fill in the defaults.
        if (version < 3) {
          state = { ...state, goals: { ...DEFAULT_GOALS, ...state.goals } };
        }
        // v4 moved analysis behind the wiat API: no model choice, and no key on the device.
        if (version < 4) {
          // Copy only the keys that exist: an undefined value would override the defaults on merge.
          const next: Partial<PersistedLedger> = {};
          if (state.entries) next.entries = state.entries;
          if (state.goals) next.goals = state.goals;
          state = next;
          void removeLegacyApiKey();
        }
        // v5 added the profile, onboarding and backup. Existing users see onboarding once;
        // their meals stay.
        if (version < 5) {
          state = { ...state, profile: null, onboardedAt: null, backup: null };
        }
        return state;
      },
      partialize: (s): PersistedLedger => ({
        entries: s.entries,
        goals: s.goals,
        profile: s.profile,
        onboardedAt: s.onboardedAt,
        backup: s.backup,
      }),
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

/** The meals, targets and profile as a backup holds them: photo thumbnails left out. */
export function takeSnapshot(): LedgerSnapshot {
  const { entries, goals, profile, onboardedAt } = useLedger.getState();
  return {
    entries: entries.map(({ thumbnail: _thumbnail, ...rest }) => rest),
    goals,
    profile,
    onboardedAt,
  };
}
