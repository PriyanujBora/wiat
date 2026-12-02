import { StyleSheet, View } from 'react-native';
import { AppText, Button, ProgressRing } from '@/components/ui';
import { space } from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { StepActions, StepLayout } from './StepLayout';

export type WelcomeStepProps = {
  onStart: () => void;
  onRestore: () => void;
};

export function WelcomeStep({ onStart, onRestore }: WelcomeStepProps) {
  const { colors } = useTheme();

  return (
    <StepLayout
      title="Eat like you train."
      titleVariant="hero"
      helper="Type what you ate or snap your plate. wiat counts calories, protein and fiber, dal and roti included."
      helperVariant="body"
      lead={
        <View style={styles.ring}>
          {/* ProgressRing animates its arc in from empty on mount, so no extra work here. */}
          <ProgressRing
            size={200}
            strokeWidth={16}
            progress={0.7}
            color={colors.accent}
            accessibilityLabel="A calorie ring, about 70 percent full"
          >
            <AppText variant="serifTitle" tone="ink">
              wiat
            </AppText>
          </ProgressRing>
        </View>
      }
      footer={
        <StepActions>
          <Button title="Get started" size="large" block onPress={onStart} />
          <Button title="I have a backup code" variant="plain" size="medium" block onPress={onRestore} />
        </StepActions>
      }
    />
  );
}

const styles = StyleSheet.create({
  ring: {
    alignSelf: 'center',
    marginTop: space.lg,
  },
});
