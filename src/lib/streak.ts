import { useMemo } from 'react';
import { addDays, todayKey } from '@/lib/dates';
import { useLoggedDays } from '@/store/ledger';

/**
 * Consecutive logged days ending today. Today may still be empty without breaking the
 * streak, so counting starts from yesterday in that case.
 */
export function currentStreak(days: Set<string>, today = todayKey()): number {
  let cursor = days.has(today) ? today : addDays(today, -1);
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

/** The longest run of consecutive logged days, ever. */
export function bestStreak(days: Set<string>): number {
  // Zero-padded keys sort in date order.
  const sorted = [...days].sort();
  let best = 0;
  let run = 0;
  let previous: string | null = null;
  for (const key of sorted) {
    run = previous !== null && addDays(previous, 1) === key ? run + 1 : 1;
    best = Math.max(best, run);
    previous = key;
  }
  return best;
}

export function useStreak(): { current: number; best: number; loggedToday: boolean } {
  const days = useLoggedDays();
  return useMemo(() => {
    const today = todayKey();
    return { current: currentStreak(days, today), best: bestStreak(days), loggedToday: days.has(today) };
  }, [days]);
}
