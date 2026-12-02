import { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, View } from 'react-native';
import Animated, { SlideInLeft, SlideInRight, SlideOutLeft, SlideOutRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { IconButton, ProgressBar } from '@/components/ui';
import { success } from '@/lib/haptics';
import { showToast } from '@/lib/toast';
import type { Goals, Profile } from '@/lib/types';
import { useLedger } from '@/store/ledger';
import { motion, space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { BodyStep, DietStep, GoalStep, NameStep, TrainingStep, type StepProps } from './ProfileSteps';
import { RestoreStep } from './RestoreStep';
import { TargetsStep } from './TargetsStep';
import { EDIT_STEPS, FIRST_RUN_STEPS, toProfile, type Draft, type StepId } from './model';
import { BACK_ICON } from './StepLayout';
import { WelcomeStep } from './WelcomeStep';

export type OnboardingFlowProps = {
  /** first-run: the onboarding route. edit: /profile, from Settings. */
  mode: 'first-run' | 'edit';
};

type Direction = 'forward' | 'back';

/**
 * The onboarding questions, one per screen. First run goes Welcome, Name, Goal, Training,
 * Body, Diet, Targets; the backup code path is off to the side. Edit mode starts at Goal,
 * prefilled from the saved profile, and ends with "Save targets".
 */
export function OnboardingFlow({ mode }: OnboardingFlowProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isEdit = mode === 'edit';
  const steps = isEdit ? EDIT_STEPS : FIRST_RUN_STEPS;

  const savedProfile = useLedger((s) => s.profile);
  const completeOnboarding = useLedger((s) => s.completeOnboarding);

  const [step, setStep] = useState<StepId>(steps[0]);
  const [direction, setDirection] = useState<Direction>('forward');
  const [draft, setDraft] = useState<Draft>(() => (isEdit && savedProfile ? { ...savedProfile } : {}));
  // Set when the whole screen is about to unmount. Reanimated's web exit animation then
  // removes a node the unmount already removed, which throws, so the step drops its exit.
  const [leaving, setLeaving] = useState(false);

  // Step changes and leaving wait one tick, shared through this ref so a double tap runs once.
  // A step change waits one render so the outgoing step's exit animation picks up the new
  // direction: Reanimated reads a leaving view's layout animation from its last render.
  const pending = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (pending.current) clearTimeout(pending.current);
  }, []);

  const goTo = (target: StepId, next: Direction) => {
    if (pending.current) return;
    setDirection(next);
    pending.current = setTimeout(() => {
      pending.current = null;
      setStep(target);
    }, 0);
  };

  /** Runs an action that unmounts this screen, after the step drops its exit animation. */
  const leave = (action: () => void) => {
    if (pending.current) return;
    setLeaving(true);
    pending.current = setTimeout(() => {
      pending.current = null;
      action();
    }, 0);
  };

  const index = steps.indexOf(step);
  const goNext = () => {
    const target = steps[index + 1];
    if (target) goTo(target, 'forward');
  };

  const goBack = () => {
    if (step === 'restore') {
      goTo('welcome', 'back');
      return;
    }
    if (index > 0) {
      goTo(steps[index - 1], 'back');
      return;
    }
    // The first edit step leaves the screen. On first run, Welcome has no back button.
    if (isEdit) leave(() => router.back());
  };

  const patch = (changes: Draft) => setDraft((current) => ({ ...current, ...changes }));

  const finish = (profile: Profile, goals: Goals) => {
    leave(() => {
      completeOnboarding(profile, goals);
      success();
      if (isEdit) {
        showToast({ message: 'Targets updated' });
        router.back();
      }
      // First run: completing onboarding sets onboardedAt, and the root guard moves to Today.
    });
  };

  const answers: StepProps = { draft, patch, onNext: goNext };

  const renderStep = () => {
    switch (step) {
      case 'welcome':
        return <WelcomeStep onStart={goNext} onRestore={() => goTo('restore', 'forward')} />;
      case 'name':
        return <NameStep {...answers} />;
      case 'goal':
        return <GoalStep {...answers} />;
      case 'training':
        return <TrainingStep {...answers} />;
      case 'body':
        return <BodyStep {...answers} />;
      case 'diet':
        return <DietStep {...answers} />;
      case 'targets':
        return <TargetsStep profile={toProfile(draft)} isEdit={isEdit} onFinish={finish} />;
      case 'restore':
        return <RestoreStep />;
    }
  };

  // Progress counts the question steps only: Welcome is not one, and Restore has no bar.
  const questions: StepId[] = steps.filter((s) => s !== 'welcome');
  const questionIndex = questions.indexOf(step);
  const progress = questionIndex >= 0 ? (questionIndex + 1) / questions.length : null;
  const showBack = step === 'restore' || index > 0 || isEdit;

  const duration = motion.base;
  const entering = direction === 'forward' ? SlideInRight.duration(duration) : SlideInLeft.duration(duration);
  const exiting = direction === 'forward' ? SlideOutLeft.duration(duration) : SlideOutRight.duration(duration);

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.root, { backgroundColor: colors.background, paddingTop: insets.top }]}
    >
      <View style={styles.topRow}>
        <View style={styles.backSlot}>
          {showBack ? (
            <IconButton icon={BACK_ICON} onPress={goBack} accessibilityLabel="Back" size={36} />
          ) : null}
        </View>
        {progress !== null ? (
          <View style={styles.bar}>
            <ProgressBar progress={progress} />
          </View>
        ) : null}
      </View>
      <View style={styles.stage}>
        <Animated.View key={step} entering={entering} exiting={leaving ? undefined : exiting} style={styles.step}>
          {renderStep()}
        </Animated.View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: space.xl,
    paddingVertical: space.sm,
    minHeight: 44,
  },
  backSlot: {
    width: 36,
    height: 36,
  },
  bar: {
    flex: 1,
    marginLeft: space.md,
  },
  stage: {
    flex: 1,
    overflow: 'hidden',
  },
  step: {
    flex: 1,
  },
});
