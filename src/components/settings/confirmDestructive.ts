import { Alert, Platform } from 'react-native';
import { showSheet } from '@/lib/sheet';

/** Destructive confirm: the system alert on iOS, wiat's own bottom sheet on Android and web. */
export function confirmDestructive(title: string, message: string, actionLabel: string, onConfirm: () => void) {
  if (Platform.OS === 'ios') {
    Alert.alert(title, message, [
      { text: 'Cancel', style: 'cancel' },
      { text: actionLabel, style: 'destructive', onPress: onConfirm },
    ]);
    return;
  }
  showSheet({
    title,
    message,
    actions: [
      { label: actionLabel, style: 'destructive', onPress: onConfirm },
      { label: 'Cancel', style: 'cancel' },
    ],
  });
}
