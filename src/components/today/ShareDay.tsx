import { useMemo, useState } from 'react';
import { Button } from '@/components/ui';
import { dayTitle } from '@/lib/dates';
import { dayTotals } from '@/lib/nutrition';
import { shareDay } from '@/lib/shareCard';
import { useStreak } from '@/lib/streak';
import { useDayEntries, useLedger } from '@/store/ledger';

/** Shares the day's numbers as a card. Sharing is silent on cancel or failure. */
export function ShareDay({ date }: { date: string }) {
  const entries = useDayEntries(date);
  const goals = useLedger((s) => s.goals);
  const name = useLedger((s) => s.profile?.name);
  const { current: streak } = useStreak();
  const [sharing, setSharing] = useState(false);

  const totals = useMemo(() => dayTotals(entries), [entries]);

  const onPress = async () => {
    setSharing(true);
    try {
      await shareDay({
        dateLabel: dayTitle(date),
        calories: totals.calories,
        calorieGoal: goals.calories,
        protein: totals.protein,
        proteinGoal: goals.protein,
        fiber: totals.fiber,
        fiberGoal: goals.fiber,
        streak,
        name: name?.trim() || undefined,
      });
    } finally {
      setSharing(false);
    }
  };

  return (
    <Button
      variant="outline"
      size="large"
      block
      title="Share my day"
      icon={{ ios: 'square.and.arrow.up', android: 'share' }}
      loading={sharing}
      onPress={onPress}
    />
  );
}
