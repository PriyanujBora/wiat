import { Platform } from 'react-native';
import { postApi } from '@/lib/api';
import {
  FEEDBACK_PATH,
  OkResponseSchema,
  WAITLIST_PATH,
  type FeedbackReason,
  type WaitlistPlatform,
} from '@/lib/contract';
import type { Entry } from '@/lib/types';

/** The four quick reasons on "Estimate off? Flag meal", in display order. */
export const FEEDBACK_OPTIONS: { reason: FeedbackReason; label: string }[] = [
  { reason: 'wrong-portion', label: 'Wrong portion' },
  { reason: 'missing-item', label: 'Missing item' },
  { reason: 'calories-high', label: 'Calories too high' },
  { reason: 'calories-low', label: 'Calories too low' },
];

/** Sends the flag with the meal as the person saw it. The photo never leaves the device. */
export async function sendFeedback(entry: Entry, reason: FeedbackReason, note: string): Promise<void> {
  await postApi(
    FEEDBACK_PATH,
    {
      entryId: entry.id,
      reason,
      note: note.trim() || undefined,
      meal: {
        title: entry.title,
        source: entry.source,
        text: entry.note,
        items: entry.items.map(({ name, portion, grams, servings, nutrients }) => ({
          name,
          portion,
          grams,
          servings,
          nutrients,
        })),
      },
    },
    OkResponseSchema,
  );
}

/** Which native beta this person would want: Play Store on Android, TestFlight on iPhone. */
export function waitlistPlatform(): WaitlistPlatform {
  if (Platform.OS === 'android' || Platform.OS === 'ios') return Platform.OS;
  if (typeof navigator === 'undefined') return 'other';
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return 'android';
  if (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) return 'ios';
  return 'other';
}

export async function joinWaitlist(email: string): Promise<void> {
  await postApi(WAITLIST_PATH, { email: email.trim(), platform: waitlistPlatform() }, OkResponseSchema);
}

const WAITLIST_KEY = 'wiat_waitlist';

/** Web: whether this browser already joined or closed the waitlist card. */
export function waitlistDone(): boolean {
  try {
    return typeof window !== 'undefined' && window.localStorage.getItem(WAITLIST_KEY) !== null;
  } catch {
    return false;
  }
}

export function markWaitlistDone(outcome: 'joined' | 'dismissed'): void {
  try {
    window.localStorage.setItem(WAITLIST_KEY, outcome);
  } catch {
    // Storage unavailable: the card just comes back next visit.
  }
}
