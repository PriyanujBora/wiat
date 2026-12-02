import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { AppText, Button, Card, Chip, TextField } from '@/components/ui';
import { FEEDBACK_OPTIONS, sendFeedback } from '@/lib/beta';
import { MAX_FEEDBACK_NOTE, type FeedbackReason } from '@/lib/contract';
import { success } from '@/lib/haptics';
import { AnalysisError, type Entry } from '@/lib/types';
import { useLedger } from '@/store/ledger';
import { motion, space } from '@/theme/tokens';

/**
 * "Estimate off? Flag meal" on a logged meal. One tap opens a reason, an optional note
 * and Send; the flag goes to the wiat team so the Indian-meal prompt can be tuned on
 * real plates. A meal is flagged once.
 */
export function FlagMeal({ entry }: { entry: Entry }) {
  const updateEntry = useLedger((s) => s.updateEntry);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<FeedbackReason | null>(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (entry.flaggedAt) {
    return (
      <AppText variant="footnote" tone="secondary" style={styles.center}>
        Flagged. Thanks, this helps wiat get Indian meals right.
      </AppText>
    );
  }

  if (!open) {
    return (
      <Button
        variant="plain"
        size="medium"
        block
        title="Estimate off? Flag meal"
        icon={{ ios: 'flag', android: 'flag' }}
        onPress={() => setOpen(true)}
      />
    );
  }

  const send = async () => {
    if (!reason || sending) return;
    setSending(true);
    setError(null);
    try {
      await sendFeedback(entry, reason, note);
      success();
      updateEntry(entry.id, { flaggedAt: new Date().toISOString() });
    } catch (caught) {
      setError(caught instanceof AnalysisError ? caught.message : 'Something went wrong. Try again.');
      setSending(false);
    }
  };

  return (
    <Animated.View entering={FadeIn.duration(motion.base)}>
      <Card style={styles.card}>
        <AppText variant="serifHeadline">What&apos;s off?</AppText>
        <View style={styles.chips} role="radiogroup" aria-label="What's off">
          {FEEDBACK_OPTIONS.map((option) => (
            <Chip
              key={option.reason}
              label={option.label}
              selected={option.reason === reason}
              onPress={() => setReason(option.reason)}
            />
          ))}
        </View>
        <TextField
          value={note}
          onChangeText={setNote}
          placeholder="Add a note (optional)"
          maxLength={MAX_FEEDBACK_NOTE}
          returnKeyType="done"
          accessibilityLabel="Note about this estimate"
        />
        <AppText variant="footnote" tone="secondary">
          Sends this meal&apos;s foods and your note to the wiat team, never the photo.
        </AppText>
        {error ? (
          <AppText variant="footnote" tone="danger">
            {error}
          </AppText>
        ) : null}
        <View style={styles.actions}>
          <Button
            block
            title="Send"
            disabled={!reason}
            loading={sending}
            onPress={() => void send()}
          />
          <Button variant="plain" size="medium" block title="Cancel" onPress={() => setOpen(false)} />
        </View>
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  center: {
    textAlign: 'center',
  },
  card: {
    gap: space.md,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: space.sm,
  },
  actions: {
    gap: space.xs,
  },
});
