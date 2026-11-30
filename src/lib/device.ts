import AsyncStorage from '@react-native-async-storage/async-storage';
import { randomUUID } from 'expo-crypto';
import { DEVICE_ID_PATTERN } from '@/lib/contract';

const KEY = 'wiat_device_id';

let pending: Promise<string> | null = null;

async function loadOrCreate(): Promise<string> {
  try {
    const stored = await AsyncStorage.getItem(KEY);
    if (stored && DEVICE_ID_PATTERN.test(stored)) return stored;
  } catch {
    // Storage unavailable: a fresh id still works, it just won't survive a reload.
  }
  const id = randomUUID();
  try {
    await AsyncStorage.setItem(KEY, id);
  } catch {
    // As above.
  }
  return id;
}

/**
 * A random id for this install, kept in app storage. It is not tied to the person and
 * exists only so the API can count today's analyses per device.
 */
export function getDeviceId(): Promise<string> {
  pending ??= loadOrCreate();
  return pending;
}
