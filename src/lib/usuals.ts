import { useMemo } from 'react';
import { addDays, todayKey } from '@/lib/dates';
import { entryTotals } from '@/lib/nutrition';
import { useLedger } from '@/store/ledger';
import type { Entry } from '@/lib/types';

/** A meal the person logs again and again, shown as a one-tap "Log again" card. */
export type Usual = {
  key: string;
  title: string;
  /** The newest entry with this key; "Log again" copies it. */
  sourceId: string;
  count: number;
  lastDate: string;
  calories: number;
  protein: number;
  fiber: number;
};

const LOOKBACK_DAYS = 30;

function normalizeText(text: string): string {
  return text.trim().toLowerCase().replace(/\s+/g, ' ');
}

/** Same title and same foods make the same meal, whatever order the items were in. */
function mealKey(entry: Entry): string {
  const names = entry.items.map((item) => normalizeText(item.name)).sort();
  return `${normalizeText(entry.title)}|${names.join(', ')}`;
}

/** Meals logged in the last 30 days, most repeated first, then most recent. */
export function findUsuals(entries: Entry[], today = todayKey(), limit = 8): Usual[] {
  const earliest = addDays(today, -(LOOKBACK_DAYS - 1));
  const groups = new Map<string, { newest: Entry; count: number; lastDate: string }>();

  for (const entry of entries) {
    if (entry.date < earliest || entry.date > today) continue;
    const key = mealKey(entry);
    const group = groups.get(key);
    if (!group) {
      groups.set(key, { newest: entry, count: 1, lastDate: entry.date });
      continue;
    }
    group.count += 1;
    if (entry.date > group.lastDate) group.lastDate = entry.date;
    if (entry.createdAt > group.newest.createdAt) group.newest = entry;
  }

  const usuals: Usual[] = [...groups].map(([key, { newest, count, lastDate }]) => {
    const totals = entryTotals(newest);
    return {
      key,
      title: newest.title,
      sourceId: newest.id,
      count,
      lastDate,
      calories: totals.calories,
      protein: totals.protein,
      fiber: totals.fiber,
    };
  });

  usuals.sort((a, b) => b.count - a.count || (a.lastDate < b.lastDate ? 1 : a.lastDate > b.lastDate ? -1 : 0));
  return usuals.slice(0, limit);
}

export function useUsuals(limit = 8): Usual[] {
  const entries = useLedger((s) => s.entries);
  return useMemo(() => findUsuals(entries, todayKey(), limit), [entries, limit]);
}
