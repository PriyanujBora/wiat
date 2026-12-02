import { useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, Share, StyleSheet, View } from 'react-native';
import { AppText, Button, ListRow, ListSection, TextField } from '@/components/ui';
import { enableBackup, restoreBackup } from '@/lib/backup';
import { BACKUP_CODE_PATTERN, normalizeBackupCode } from '@/lib/contract';
import { success } from '@/lib/haptics';
import { showToast } from '@/lib/toast';
import { useLedger } from '@/store/ledger';
import * as tokens from '@/theme/tokens';
import { useTheme } from '@/theme/useTheme';
import { confirmDestructive } from './confirmDestructive';

/** Monospace-looking, per platform. */
const MONO = Platform.select({ ios: 'Menlo', android: 'monospace', default: 'monospace' });
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MINUTE_MS = 60_000;

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** "just now", "2 min ago", "3 h ago", then the date. */
export function formatSavedAt(iso: string, now: number): string {
  const saved = new Date(iso);
  const minutes = Math.floor((now - saved.getTime()) / MINUTE_MS);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${saved.getDate()} ${MONTHS[saved.getMonth()]}`;
}

/** Off: one row to turn backup on. On: the code, when it was saved, and restore. Restore is available in both. */
export function BackupSection() {
  const backup = useLedger((s) => s.backup);
  return backup ? <BackupOn code={backup.code} lastSavedAt={backup.lastSavedAt} /> : <BackupOff />;
}

/**
 * The "Restore from a code" row and its panel. Used by both states, so the row and the
 * flow are the same whether or not backup is on here. The panel is returned as a node
 * (not a component) so it sits directly inside the ListSection and dividers still work.
 */
function useRestoreFlow(): { row: ReactNode; panel: ReactNode } {
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [restoreText, setRestoreText] = useState('');
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);

  const restore = () => {
    if (restoring) return;
    const normalized = normalizeBackupCode(restoreText);
    if (!BACKUP_CODE_PATTERN.test(normalized)) {
      setRestoreError("That code doesn't look right. It has 16 letters and numbers.");
      return;
    }
    confirmDestructive(
      'Replace the meals on this device?',
      'The meals and targets on this device will be replaced with the ones in the backup.',
      'Replace',
      () => {
        setRestoring(true);
        setRestoreError(null);
        restoreBackup(normalized)
          .then(() => {
            setRestoreText('');
            setRestoreOpen(false);
            success();
            showToast({ message: 'Your meals are back' });
          })
          .catch((error: unknown) => setRestoreError(errorMessage(error, 'Something went wrong. Try again.')))
          .finally(() => setRestoring(false));
      },
    );
  };

  const row = (
    <ListRow
      title="Restore from a code"
      accessory="chevron"
      onPress={() => {
        setRestoreOpen((open) => !open);
        setRestoreError(null);
      }}
    />
  );

  const panel = restoreOpen ? (
    <View style={styles.restorePanel}>
      <TextField
        label="Restore code"
        value={restoreText}
        onChangeText={(text) => {
          setRestoreText(text);
          setRestoreError(null);
        }}
        placeholder="XXXX-XXXX-XXXX-XXXX"
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        returnKeyType="go"
        onSubmitEditing={restore}
      />
      {restoreError ? (
        <AppText variant="footnote" tone="danger">
          {restoreError}
        </AppText>
      ) : null}
      <Button
        title="Restore"
        size="medium"
        block
        loading={restoring}
        disabled={restoreText.trim() === ''}
        onPress={restore}
      />
    </View>
  ) : null;

  return { row, panel };
}

function BackupOff() {
  const { colors } = useTheme();
  const [busy, setBusy] = useState(false);
  const restore = useRestoreFlow();

  const turnOn = () => {
    if (busy) return;
    setBusy(true);
    enableBackup()
      .catch((error: unknown) =>
        showToast({ message: errorMessage(error, "Couldn't turn on backup. Try again.") }),
      )
      .finally(() => setBusy(false));
  };

  return (
    <ListSection
      title="Backup"
      footer="Back up your meals so a new phone or a cleared browser doesn't lose them."
    >
      <ListRow
        title={busy ? 'Turning on backup' : 'Turn on backup'}
        onPress={turnOn}
        right={busy ? <ActivityIndicator color={colors.inkSecondary} /> : undefined}
      />
      {restore.row}
      {restore.panel}
    </ListSection>
  );
}

function BackupOn({ code, lastSavedAt }: { code: string; lastSavedAt: string | null }) {
  const { colors } = useTheme();
  const now = useNow();
  const restore = useRestoreFlow();

  const copyCode = async () => {
    if (Platform.OS === 'web') {
      try {
        await navigator.clipboard.writeText(code);
        showToast({ message: 'Code copied' });
      } catch {
        showToast({ message: "Couldn't copy. Select the code and copy it." });
      }
      return;
    }
    // Share sheet: the person can copy, or save the code to a notes app.
    Share.share({ message: code }).catch(() => undefined);
  };

  return (
    <ListSection
      title="Backup"
      footer="Keep this code somewhere safe. It's the only way to restore your meals."
    >
      <View style={styles.codeRow}>
        <View style={styles.codeText}>
          <AppText variant="footnote" tone="secondary">
            Your restore code
          </AppText>
          <AppText selectable style={[styles.code, { color: colors.ink }]}>
            {code}
          </AppText>
        </View>
        <Button title="Copy" variant="plain" size="medium" onPress={copyCode} accessibilityLabel="Copy restore code" />
      </View>
      <ListRow title={lastSavedAt ? `Last saved ${formatSavedAt(lastSavedAt, now)}` : 'Not saved yet'} />
      {restore.row}
      {restore.panel}
    </ListSection>
  );
}

/** The current time, refreshed each minute so "2 min ago" keeps up. */
function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), MINUTE_MS);
    return () => clearInterval(timer);
  }, []);
  return now;
}

const styles = StyleSheet.create({
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: tokens.space.md,
    minHeight: tokens.hitTarget,
    paddingVertical: tokens.space.md,
    paddingHorizontal: tokens.space.lg,
  },
  codeText: {
    flex: 1,
    gap: tokens.space.xs,
  },
  code: {
    fontFamily: MONO,
    fontSize: tokens.type.headline.fontSize,
    lineHeight: tokens.type.headline.lineHeight,
    letterSpacing: 1,
  },
  restorePanel: {
    gap: tokens.space.md,
    paddingHorizontal: tokens.space.lg,
    paddingVertical: tokens.space.md,
  },
});
