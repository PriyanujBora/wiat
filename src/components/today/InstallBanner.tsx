import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { AppText, Button, Card, Icon, IconButton } from '@/components/ui';
import { dismissBanner, promptInstall, useInstall, wasBannerDismissed } from '@/lib/install';
import { useLedger } from '@/store/ledger';
import { motion, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';

/**
 * Web only. After the first meal is logged, suggests keeping wiat on the Home Screen so
 * it is one tap away at the next meal. Hidden once installed, dismissed, or when the
 * browser offers no way to install.
 */
export function InstallBanner() {
  const { colors } = useTheme();
  const method = useInstall((s) => s.method);
  const hasLogged = useLedger((s) => s.entries.length > 0);
  const [dismissed, setDismissed] = useState(() => Platform.OS !== 'web' || wasBannerDismissed());

  if (dismissed || !hasLogged || !method) return null;

  const close = () => {
    dismissBanner();
    setDismissed(true);
  };

  const install = async () => {
    if (await promptInstall()) close();
  };

  return (
    <Animated.View entering={FadeIn.duration(motion.base)} exiting={FadeOut.duration(motion.fast)}>
      <Card style={styles.card}>
        <Icon
          ios="plus.app"
          android={method === 'ios' ? 'ios_share' : 'add_to_home_screen'}
          size={22}
          color={colors.accent}
          style={styles.icon}
        />
        <View style={styles.text}>
          <AppText variant="subhead" weight="semibold">
            Add wiat to your Home Screen
          </AppText>
          <AppText variant="footnote" tone="secondary">
            {method === 'ios'
              ? 'Tap Share, then Add to Home Screen. It opens like an app at your next meal.'
              : 'It opens like an app, one tap away at your next meal.'}
          </AppText>
          {method === 'prompt' ? (
            <View style={styles.action}>
              <Button variant="secondary" size="medium" title="Add to Home Screen" onPress={() => void install()} />
            </View>
          ) : null}
        </View>
        <IconButton
          icon={{ ios: 'xmark', android: 'close' }}
          size={28}
          iconSize={14}
          color={colors.inkSecondary}
          accessibilityLabel="Dismiss"
          onPress={close}
        />
      </Card>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
  },
  icon: {
    marginTop: 2,
  },
  text: {
    flex: 1,
    gap: space.xs,
  },
  action: {
    marginTop: space.sm,
    alignSelf: 'flex-start',
  },
});
