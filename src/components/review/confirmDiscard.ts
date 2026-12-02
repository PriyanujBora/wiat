import { ActionSheetIOS, Platform } from 'react-native';
import { showSheet } from '@/lib/sheet';

const TITLE = 'Discard this meal?';
const MESSAGE = "The foods and your answers won't be saved.";
const DISCARD_LABEL = 'Discard meal';
const KEEP_LABEL = 'Keep editing';

/**
 * Asks before closing the Review sheet throws away an analyzed meal. iOS uses an action
 * sheet with a destructive item (the system's discard pattern); Android and web use wiat's
 * own bottom sheet.
 */
export function confirmDiscard(onDiscard: () => void): void {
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
  showSheet({
    title: TITLE,
    message: MESSAGE,
    actions: [
      { label: DISCARD_LABEL, style: 'destructive', onPress: onDiscard },
      { label: KEEP_LABEL, style: 'cancel' },
    ],
  });
}
