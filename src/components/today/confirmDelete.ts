import { ActionSheetIOS, Alert, Platform } from 'react-native';
import { showSheet } from '@/lib/sheet';

type ConfirmDeleteOptions = {
  /** iOS only: use an action sheet (the long-press menu style) instead of an alert. */
  sheet?: boolean;
  onConfirm: () => void;
  /** Runs when the person keeps the meal, e.g. to close a swiped-open row. */
  onCancel?: () => void;
};

const TITLE = 'Delete this meal?';
const MESSAGE = "It comes off the day's totals. This can't be undone.";
const DELETE_LABEL = 'Delete meal';

/**
 * Asks before a permanent delete. iOS uses the system action sheet (or alert); Android
 * and web use wiat's own bottom sheet, since their system dialogs don't match the app.
 */
export function confirmDelete({ sheet = false, onConfirm, onCancel }: ConfirmDeleteOptions): void {
  if (Platform.OS === 'ios') {
    if (sheet) {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          title: TITLE,
          message: MESSAGE,
          options: [DELETE_LABEL, 'Cancel'],
          destructiveButtonIndex: 0,
          cancelButtonIndex: 1,
        },
        (index) => (index === 0 ? onConfirm() : onCancel?.()),
      );
      return;
    }
    Alert.alert(TITLE, MESSAGE, [
      { text: 'Cancel', style: 'cancel', onPress: onCancel },
      { text: DELETE_LABEL, style: 'destructive', onPress: onConfirm },
    ]);
    return;
  }
  showSheet({
    title: TITLE,
    message: MESSAGE,
    actions: [
      { label: DELETE_LABEL, style: 'destructive', icon: { ios: 'trash', android: 'delete' }, onPress: onConfirm },
      { label: 'Cancel', style: 'cancel', onPress: onCancel },
    ],
  });
}
