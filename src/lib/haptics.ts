import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** Haptics are best-effort: never throw, never block, nothing on web. */
function fire(task: () => Promise<void>): void {
  if (Platform.OS === 'web') return;
  try {
    task().catch(() => undefined);
  } catch {
    // Device without a haptic engine.
  }
}

export function tap(): void {
  fire(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

export function select(): void {
  fire(() => Haptics.selectionAsync());
}

export function success(): void {
  fire(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

export function warning(): void {
  fire(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}
