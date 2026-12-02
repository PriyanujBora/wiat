import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { AppText, Button, TextField } from '@/components/ui';
import { success } from '@/lib/haptics';
import { normalizeBackupCode, BACKUP_CODE_PATTERN } from '@/lib/contract';
import { restoreBackup } from '@/lib/backup';
import { AnalysisError } from '@/lib/types';
import { showToast } from '@/lib/toast';
import { StepLayout } from './StepLayout';

/** 16 characters plus three dashes. */
const CODE_LENGTH = 19;

export function RestoreStep() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = BACKUP_CODE_PATTERN.test(code);

  const restore = async () => {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    try {
      await restoreBackup(code);
      success();
      showToast({ message: 'Your meals are back' });
    } catch (caught) {
      setError(
        caught instanceof AnalysisError ? caught.message : "Couldn't restore right now. Check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <StepLayout
      title="Welcome back."
      helper="Enter the 16-character code from your old phone."
      footer={<Button title="Restore my meals" size="large" block loading={busy} disabled={!ready} onPress={restore} />}
    >
      <TextField
        value={code}
        onChangeText={(text) => setCode(normalizeBackupCode(text).slice(0, CODE_LENGTH))}
        placeholder="XXXX-XXXX-XXXX-XXXX"
        accessibilityLabel="Backup code"
        autoCapitalize="characters"
        autoCorrect={false}
        autoComplete="off"
        spellCheck={false}
        returnKeyType="go"
        onSubmitEditing={restore}
        style={styles.code}
      />
      {error ? (
        <AppText variant="footnote" tone="danger">
          {error}
        </AppText>
      ) : null}
    </StepLayout>
  );
}

const styles = StyleSheet.create({
  code: {
    letterSpacing: 1,
  },
});
