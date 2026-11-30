import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { todayKey } from '@/lib/dates';
import { removeLegacyApiKey } from '@/lib/legacyKey';
import { ledgerStorage, requestPersistentStorage } from '@/lib/webStorage';
import { DEFAULT_GOALS } from '@/lib/types';
import type { Entry, Goals } from '@/lib/types';

type LedgerState = {
  entries: Entry[];
  goals: Goals;
  selectedDate: string;
  hydrated: boolean;
  addEntry(e: Entry): void;
  removeEntry(id: string): void;
  updateEntry(id: string, patch: Partial<Omit<Entry, 'id'>>): void;
  setGoals(g: Partial<Goals>): void;
  selectDate(key: string): void;
  clearAll(): void;
};

type PersistedLedger = Pick<LedgerState, 'entries' | 'goals'>;

export const useLedger = create<LedgerState>()(
  persist(
    (set) => ({
      entries: [],
      goals: DEFAULT_GOALS,
      selectedDate: todayKey(),
      hydrated: false,
      addEntry: (e) => {
        set((s) => ({ entries: [...s.entries, e] }));
        requestPersistentStorage();
      },
      removeEntry: (id) => set((s) => ({ entries: s.entries.filter((e) => e.id !== id) })),
      updateEntry: (id, patch) =>
        set((s) => ({ entries: s.entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) })),
      setGoals: (g) => set((s) => ({ goals: { ...s.goals, ...g } })),
      selectDate: (key) => set({ selectedDate: key }),
      clearAll: () => set({ entries: [] }),
    }),
    {
      name: 'ate-ledger-v1',
      version: 4,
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
        return state;
      },
      partialize: (s): PersistedLedger => ({ entries: s.entries, goals: s.goals }),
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
