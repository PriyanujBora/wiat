import { Stack } from 'expo-router';
import { OnboardingFlow } from '@/components/onboarding/OnboardingFlow';

export default function ProfileScreen() {
  return (
    <>
      {/* The flow draws its own back button, so the native header is hidden here. */}
      <Stack.Screen options={{ headerShown: false, gestureEnabled: false }} />
      <OnboardingFlow mode="edit" />
    </>
  );
}
