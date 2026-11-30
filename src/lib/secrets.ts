import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const KEY = 'deepseek_api_key';

function webStorage(): Storage | null {
  return typeof window === 'undefined' ? null : window.localStorage;
}

export async function getApiKey(): Promise<string | null> {
  try {
    const value =
      Platform.OS === 'web' ? (webStorage()?.getItem(KEY) ?? null) : await SecureStore.getItemAsync(KEY);
    return value || null;
  } catch {
    return null;
  }
}

/** Throws when the key cannot be stored, so Settings can tell the user. */
export async function setApiKey(key: string): Promise<void> {
  const trimmed = key.trim();
  if (Platform.OS === 'web') {
    webStorage()?.setItem(KEY, trimmed);
    return;
  }
  await SecureStore.setItemAsync(KEY, trimmed);
}

export async function removeApiKey(): Promise<void> {
  try {
    if (Platform.OS === 'web') {
      webStorage()?.removeItem(KEY);
    } else {
      await SecureStore.deleteItemAsync(KEY);
    }
  } catch {
    // Nothing stored or storage unavailable: the key is gone either way.
  }
}
