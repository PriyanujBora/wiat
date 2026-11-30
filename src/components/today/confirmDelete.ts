import { ActionSheetIOS, Alert, Platform } from 'react-native';

type ConfirmDeleteOptions = {
  /** iOS only: use an action sheet (the long-press menu style) instead of an alert. */
  sheet?: boolean;
  onConfirm: () => void;
};

const TITLE = 'Delete this meal?';
const MESSAGE = "This can't be undone.";
const DELETE_LABEL = 'Delete';

/**
 * Asks before a permanent delete. iOS uses an action sheet with a destructive
 * item when `sheet` is set, native alerts elsewhere, and window.confirm on web,
 * where Alert has no buttons.
 */
export function confirmDelete({ sheet = false, onConfirm }: ConfirmDeleteOptions): void {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined' && window.confirm(`${TITLE}\n${MESSAGE}`)) onConfirm();
    return;
  }
  if (Platform.OS === 'ios' && sheet) {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title: TITLE,
        message: MESSAGE,
        options: [DELETE_LABEL, 'Cancel'],
        destructiveButtonIndex: 0,
        cancelButtonIndex: 1,
      },
      (index) => {
        if (index === 0) onConfirm();
      },
    );
    return;
  }
  Alert.alert(TITLE, MESSAGE, [
    { text: 'Cancel', style: 'cancel' },
    { text: DELETE_LABEL, style: 'destructive', onPress: onConfirm },
  ]);
}
