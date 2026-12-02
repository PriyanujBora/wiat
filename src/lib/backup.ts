import { getRandomBytes } from 'expo-crypto';
import { useEffect } from 'react';
import { z } from 'zod';
import { postApi } from '@/lib/api';
import {
  BACKUP_CODE_ALPHABET,
  BACKUP_CODE_PATTERN,
  BACKUP_PATH,
  BackupResponseSchema,
  RESTORE_PATH,
  RestoreResponseSchema,
  normalizeBackupCode,
} from '@/lib/contract';
import { AnalysisError } from '@/lib/types';
import type { Entry, Goals, Profile } from '@/lib/types';
import { takeSnapshot, useLedger } from '@/store/ledger';
import type { LedgerSnapshot } from '@/store/ledger';

const BACKUP_TIMEOUT_MS = 30_000;
const AUTO_SAVE_DELAY_MS = 8_000;

/** 10 random bytes are 80 bits, which is exactly 16 characters of 5 bits each. */
export function generateBackupCode(): string {
  const bytes = getRandomBytes(10);
  let buffer = 0;
  let bits = 0;
  let chars = '';
  for (const byte of bytes) {
    buffer = (buffer << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      bits -= 5;
      chars += BACKUP_CODE_ALPHABET[(buffer >>> bits) & 0x1f];
    }
    // Keep only the bits still waiting to be read, so the buffer never grows.
    buffer &= (1 << bits) - 1;
  }
  return [0, 4, 8, 12].map((start) => chars.slice(start, start + 4)).join('-');
}

/** Uploads the current ledger under `code`. Resolves with the server's save time. */
export async function saveBackup(code: string): Promise<string> {
  const response = await postApi(
    BACKUP_PATH,
    { code, snapshot: takeSnapshot() },
    BackupResponseSchema,
    { timeoutMs: BACKUP_TIMEOUT_MS },
  );
  return response.savedAt;
}

/** Checks the restored data's shape only; anything beyond that is trusted as the app wrote it. */
const RestoredSnapshotSchema = z.object({
  entries: z.array(z.custom<Entry>((value) => typeof value === 'object' && value !== null)),
  goals: z.custom<Goals>((value) => typeof value === 'object' && value !== null),
  profile: z.custom<Profile>((value) => typeof value === 'object' && value !== null).nullish(),
  onboardedAt: z.string().nullish(),
});

/** Replaces this device's meals and targets with the backup kept under `codeInput`. */
export async function restoreBackup(codeInput: string): Promise<void> {
  const code = normalizeBackupCode(codeInput);
  if (!BACKUP_CODE_PATTERN.test(code)) {
    throw new AnalysisError('unknown', "That code doesn't look right. It has 16 letters and numbers.");
  }
  const response = await postApi(RESTORE_PATH, { code }, RestoreResponseSchema);
  const parsed = RestoredSnapshotSchema.safeParse(response.snapshot);
  if (!parsed.success) throw new AnalysisError('unknown', "That backup couldn't be read. Try again.");

  const snapshot: LedgerSnapshot = {
    entries: parsed.data.entries,
    goals: parsed.data.goals,
    profile: parsed.data.profile ?? null,
    onboardedAt: parsed.data.onboardedAt ?? null,
  };
  const ledger = useLedger.getState();
  ledger.restoreSnapshot(snapshot);
  ledger.setBackup({ code, lastSavedAt: response.savedAt });
}

/** Turns backup on: makes a new code, saves the ledger under it, and returns the code to show. */
export async function enableBackup(): Promise<string> {
  const code = generateBackupCode();
  const savedAt = await saveBackup(code);
  useLedger.getState().setBackup({ code, lastSavedAt: savedAt });
  return code;
}

/**
 * While backup is on, saves 8 s after the last change to meals, targets or profile. Only
 * those three are watched: saving updates `backup`, and reacting to that would loop.
 * Failures are silent; the next change tries again.
 */
export function useAutoBackup(): void {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;

    const saveNow = () => {
      timer = undefined;
      const backup = useLedger.getState().backup;
      if (!backup) return;
      saveBackup(backup.code)
        .then((savedAt) => {
          // The person may have restored a different code while the save was in flight.
          const current = useLedger.getState().backup;
          if (current?.code === backup.code) useLedger.getState().setBackup({ code: backup.code, lastSavedAt: savedAt });
        })
        .catch(() => undefined);
    };

    const unsubscribe = useLedger.subscribe((state, previous) => {
      if (!state.backup) return;
      if (state.entries === previous.entries && state.goals === previous.goals && state.profile === previous.profile) {
        return;
      }
      if (timer) clearTimeout(timer);
      timer = setTimeout(saveNow, AUTO_SAVE_DELAY_MS);
    });

    return () => {
      unsubscribe();
      if (timer) clearTimeout(timer);
    };
  }, []);
}
