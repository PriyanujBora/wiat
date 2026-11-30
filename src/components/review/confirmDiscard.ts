import { ActionSheetIOS, Alert, Platform } from 'react-native';

const TITLE = 'Discard this meal?';
const MESSAGE = "The foods and your answers won't be saved.";
const DISCARD_LABEL = 'Discard meal';
const KEEP_LABEL = 'Keep editing';

/**
 * Asks before closing the Review sheet throws away an analyzed meal. iOS uses an action
 * sheet with a destructive item (the system's discard pattern), Android an alert, and web
 * window.confirm, where Alert has no buttons.
 */
export function confirmDiscard(onDiscard: () => void): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${TITLE}\n${MESSAGE}`)) onDiscard();
    return;
  }
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: TITLE,
        message: MESSAGE,
        options: [DISCARD_LABEL, KEEP_LABEL],
        destructiveButtonIndex: 0,
        cancelButtonIndex: 1,
      },
      (index) => {
        if (index === 0) onDiscard();
      },
    );
    return;
  }
  Alert.alert(TITLE, MESSAGE, [
    { text: KEEP_LABEL, style: 'cancel' },
    { text: DISCARD_LABEL, style: 'destructive', onPress: onDiscard },
  ]);
}
