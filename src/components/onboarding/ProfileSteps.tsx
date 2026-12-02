import { useEffect, useRef } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';
import { AppText, Button, ChoiceRow, NumberField, RoundButton, Segmented, TextField } from '@/components/ui';
import type { Diet, Sex, TrainingDays, TrainingGoal } from '@/lib/types';
import { motion, space } from '@/theme/tokens';
import {
  AGE_RANGE,
  DIET_OPTIONS,
  GOAL_OPTIONS,
  HEIGHT_RANGE,
  SEX_OPTIONS,
  TRAINING_OPTIONS,
  WEIGHT_RANGE,
  bodyIsValid,
  outOfRange,
  type ChoiceOption,
  type Draft,
} from './model';
import { NEXT_ICON, StepLayout } from './StepLayout';

/** What every answer step gets from the flow. */
export type StepProps = {
  draft: Draft;
  patch: (changes: Draft) => void;
  onNext: () => void;
};

/** Digits only, as a number; blank stays undefined. */
function parseDigits(text: string): number | undefined {
  const digits = text.replace(/\D/g, '');
  return digits === '' ? undefined : Number(digits);
}

function numberText(value: number | undefined): string {
  return value === undefined ? '' : String(value);
}

export function NameStep({ draft, patch, onNext }: StepProps) {
  const field = useRef<TextInputInstance>(null);

  // Focus after the slide-in: focusing during the entering animation makes the page jump.
  useEffect(() => {
    const timer = setTimeout(() => field.current?.focus(), motion.base);
    return () => clearTimeout(timer);
  }, []);

  const skip = () => {
    patch({ name: '' });
    onNext();
  };

  return (
    <StepLayout
      title="What should we call you?"
      helper="First name is fine. Skip it if you like."
      footer={
        <>
          <Button title="Skip" variant="plain" size="medium" onPress={skip} />
          <RoundButton icon={NEXT_ICON} accessibilityLabel="Continue" onPress={onNext} />
        </>
      }
    >
      <TextField
        ref={field}
        value={draft.name ?? ''}
        onChangeText={(name) => patch({ name })}
        placeholder="Your first name"
        accessibilityLabel="First name"
        autoComplete="given-name"
        textContentType="givenName"
        autoCapitalize="words"
        returnKeyType="next"
        onSubmitEditing={onNext}
      />
    </StepLayout>
  );
}

type ChoiceStepProps<T extends string> = {
  title: string;
  helper: string;
  options: ChoiceOption<T>[];
  value: T | undefined;
  onSelect: (value: T) => void;
  onNext: () => void;
};

function ChoiceStep<T extends string>({ title, helper, options, value, onSelect, onNext }: ChoiceStepProps<T>) {
  return (
    <StepLayout
      title={title}
      helper={helper}
      footer={<RoundButton icon={NEXT_ICON} accessibilityLabel="Continue" disabled={value === undefined} onPress={onNext} />}
    >
      <View style={styles.options}>
        {options.map((option) => (
          <ChoiceRow
            key={option.value}
            title={option.title}
            detail={option.detail}
            selected={value === option.value}
            onPress={() => onSelect(option.value)}
          />
        ))}
      </View>
    </StepLayout>
  );
}

export function GoalStep({ draft, patch, onNext }: StepProps) {
  return (
    <ChoiceStep<TrainingGoal>
      title="What are you training for?"
      helper="We use this to set your calories and protein."
      options={GOAL_OPTIONS}
      value={draft.goal}
      onSelect={(goal) => patch({ goal })}
      onNext={onNext}
    />
  );
}

export function TrainingStep({ draft, patch, onNext }: StepProps) {
  return (
    <ChoiceStep<TrainingDays>
      title="How often do you train?"
      helper="Rest days count too. Pick your usual week."
      options={TRAINING_OPTIONS}
      value={draft.trainingDays}
      onSelect={(trainingDays) => patch({ trainingDays })}
      onNext={onNext}
    />
  );
}

export function DietStep({ draft, patch, onNext }: StepProps) {
  return (
    <ChoiceStep<Diet>
      title="How do you eat?"
      helper="We only suggest protein foods that fit how you eat."
      options={DIET_OPTIONS}
      value={draft.diet}
      onSelect={(diet) => patch({ diet })}
      onNext={onNext}
    />
  );
}

export function BodyStep({ draft, patch, onNext }: StepProps) {
  const invalid =
    outOfRange(draft.age, AGE_RANGE) || outOfRange(draft.heightCm, HEIGHT_RANGE) || outOfRange(draft.weightKg, WEIGHT_RANGE);

  return (
    <StepLayout
      title="A little about you."
      helper="Only used to work out your targets. It stays on your phone."
      footer={<RoundButton icon={NEXT_ICON} accessibilityLabel="Continue" disabled={!bodyIsValid(draft)} onPress={onNext} />}
    >
      <Segmented options={SEX_OPTIONS} value={draft.sex ?? ''} onChange={(value) => patch({ sex: value as Sex })} />
      <View style={styles.fields}>
        <NumberField
          label="Age"
          unit="years"
          value={numberText(draft.age)}
          onChangeText={(text) => patch({ age: parseDigits(text) })}
          accessibilityLabel="Age in years"
          placeholder="25"
          maxLength={3}
        />
        <NumberField
          label="Height"
          unit="cm"
          value={numberText(draft.heightCm)}
          onChangeText={(text) => patch({ heightCm: parseDigits(text) })}
          accessibilityLabel="Height in centimetres"
          placeholder="170"
          maxLength={3}
        />
        <NumberField
          label="Weight"
          unit="kg"
          value={numberText(draft.weightKg)}
          onChangeText={(text) => patch({ weightKg: parseDigits(text) })}
          accessibilityLabel="Weight in kilograms"
          placeholder="70"
          maxLength={3}
        />
      </View>
      {invalid ? (
        <AppText variant="footnote" tone="danger">
          Check your age, height and weight.
        </AppText>
      ) : null}
    </StepLayout>
  );
}

const styles = StyleSheet.create({
  options: {
    gap: space.md,
  },
  fields: {
    gap: space.lg,
  },
});
