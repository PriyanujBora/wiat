import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, type IconName } from '@/components/ui';
import { space } from '@/theme/tokens';

export const BACK_ICON: IconName = { ios: 'chevron.left', android: 'arrow_back' };
export const NEXT_ICON: IconName = { ios: 'arrow.right', android: 'arrow_forward' };

export type StepLayoutProps = {
  title: string;
  titleVariant?: 'hero' | 'serifTitle';
  helper?: string;
  helperVariant?: 'subhead' | 'body';
  /** Drawn above the title (the Welcome ring). */
  lead?: ReactNode;
  children?: ReactNode;
  /** Pinned at the bottom, above the safe area: the Continue button or the step's own actions. */
  footer: ReactNode;
};

/**
 * One onboarding step: the question, its helper, the answer controls, and the footer actions.
 * The body scrolls when it does not fit (small phones, the body step). The footer sits below it,
 * and the whole screen sits inside the keyboard-avoiding view, so the footer clears the keyboard.
 */
export function StepLayout({
  title,
  titleVariant = 'serifTitle',
  helper,
  helperVariant = 'subhead',
  lead,
  children,
  footer,
}: StepLayoutProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={styles.fill}>
      <ScrollView
        style={styles.fill}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
      >
        {lead}
        <View style={styles.header}>
          <AppText variant={titleVariant} accessibilityRole="header">
            {title}
          </AppText>
          {helper ? (
            <AppText variant={helperVariant} tone="secondary">
              {helper}
            </AppText>
          ) : null}
        </View>
        {children}
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + space.md }]}>{footer}</View>
    </View>
  );
}

/** Two or more full-width actions in the footer, stacked and sharing its width. */
export function StepActions({ children }: { children: ReactNode }) {
  return <View style={styles.actions}>{children}</View>;
}

const styles = StyleSheet.create({
  fill: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    paddingHorizontal: space.xl,
    paddingTop: space.lg,
    paddingBottom: space.xxl,
    gap: space.xxl,
  },
  header: {
    gap: space.sm,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: space.md,
    paddingHorizontal: space.xl,
    paddingTop: space.md,
  },
  actions: {
    flex: 1,
    gap: space.sm,
  },
});
