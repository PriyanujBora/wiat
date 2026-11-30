import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { AppText, Button, Card, IconButton, TextField } from '@/components/ui';
import { joinWaitlist, markWaitlistDone, waitlistDone, waitlistPlatform } from '@/lib/beta';
import { success } from '@/lib/haptics';
import { useInstallCardVisible } from '@/lib/install';
import { AnalysisError } from '@/lib/types';
import { useLedger } from '@/store/ledger';
import { motion, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/** Shown from the third logged meal: people who come back are the testers worth inviting. */
const MEALS_BEFORE_ASKING = 3;
const LOOKS_LIKE_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const COPY = {
  android: 'Drop your Play Store Gmail to get the native Android app first.',
  ios: 'Leave your email to get the iPhone app first.',
  other: 'Leave your email to get the native app first.',
} as const;

/**
 * Web only. A quiet card on Today that turns regular web testers into the native beta:
 * the Play Store's closed test needs testers' Google emails before it can start.
 * Never shown at the same time as the Home Screen card.
 */
export function WaitlistCard() {
  const { colors } = useTheme();
  const mealCount = useLedger((s) => s.entries.length);
  const installCardVisible = useInstallCardVisible();
  const [hidden, setHidden] = useState(() => Platform.OS !== 'web' || waitlistDone());
  const [joined, setJoined] = useState(false);
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (hidden || installCardVisible || mealCount < MEALS_BEFORE_ASKING) return null;

  const valid = LOOKS_LIKE_EMAIL.test(email.trim());

  const close = () => {
    if (!joined) markWaitlistDone('dismissed');
    setHidden(true);
  };

  const join = async () => {
    if (sending || !valid) return;
    setSending(true);
    setError(null);
    try {
      await joinWaitlist(email);
      success();
      markWaitlistDone('joined');
      setJoined(true);
    } catch (caught) {
      setError(caught instanceof AnalysisError ? caught.message : 'Something went wrong. Try again.');
    } finally {
      setSending(false);
    }
  };

  return (
    <Animated.View entering={FadeIn.duration(motion.base)} exiting={FadeOut.duration(motion.fast)}>
      <Card style={styles.card}>
        <View style={styles.head}>
          <AppText variant="subhead" weight="semibold" style={styles.title}>
            {joined ? 'You’re on the list' : 'Using wiat daily?'}
          </AppText>
          <IconButton
            icon={{ ios: 'xmark', android: 'close' }}
            size={28}
            iconSize={14}
            color={colors.inkSecondary}
            accessibilityLabel="Dismiss"
            onPress={close}
          />
        </View>
        {joined ? (
          <AppText variant="footnote" tone="secondary">
            We’ll email you when the native app is ready to test.
          </AppText>
        ) : (
          <>
            <AppText variant="footnote" tone="secondary">
              {COPY[waitlistPlatform()]}
            </AppText>
            <TextField
              value={email}
              onChangeText={setEmail}
              placeholder="you@gmail.com"
              keyboardType="email-address"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="send"
              onSubmitEditing={() => void join()}
              accessibilityLabel="Email for the native app beta"
            />
            {error ? (
              <AppText variant="footnote" tone="danger">
                {error}
              </AppText>
            ) : null}
            <View style={styles.row}>
              <AppText variant="caption" tone="secondary" style={styles.privacy}>
                Only used to invite you to the beta.
              </AppText>
              <Button
                variant="secondary"
                size="medium"
                title="Join"
                disabled={!valid}
                loading={sending}
                onPress={() => void join()}
              />
            </View>
          </>
        )}
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: space.sm,
  },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
  },
  title: {
    flex: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
  },
  privacy: {
    flex: 1,
  },
});
