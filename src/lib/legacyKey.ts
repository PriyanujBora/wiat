import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/** Where builds before the wiat API kept the user's own DeepSeek key. */
const KEY = 'deepseek_api_key';

/** Deletes a key left by an older build. Meals now go through the wiat API, which holds its own key. */
export async function removeLegacyApiKey(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') window.localStorage.removeItem(KEY);
    } else {
      await SecureStore.deleteItemAsync(KEY);
    }
  } catch {
    // Nothing stored or storage unavailable: nothing to clean up.
  }
}
