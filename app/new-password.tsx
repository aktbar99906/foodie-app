import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, TextField } from '@/components/ui';
import { isPasswordValid, passwordRules } from '@/src/auth/validation';
import { useAuth } from '@/src/state/AuthStore';
import { colors } from '@/src/theme';

// Opened from the link in a password-reset email (Supabase): choose a new password.
export default function NewPassword() {
  const { setNewPassword, signOut } = useAuth();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError('');
    if (!isPasswordValid(password)) return setError('The password does not meet the rules below.');
    if (password !== confirm) return setError('The passwords do not match.');
    setBusy(true);
    const result = await setNewPassword(password);
    setBusy(false);
    if (!result.ok) setError(result.error);
    // On success the app opens as usual, signed in.
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Set a new password</Text>
      <TextField label="New password" value={password} onChangeText={setPassword} secure autoComplete="new-password" />
      <View style={{ gap: 2, marginTop: -6 }}>
        {passwordRules.map((r) => {
          const ok = r.test(password);
          return (
            <Text key={r.id} style={{ fontSize: 13, color: ok ? colors.friend : colors.muted }}>
              {ok ? '✓' : '•'} {r.label}
            </Text>
          );
        })}
      </View>
      <TextField label="Confirm password" value={confirm} onChangeText={setConfirm} secure autoComplete="new-password" error={error} />
      <Button label={busy ? 'Saving…' : 'Save password'} onPress={submit} disabled={busy} />
      <Button label="Cancel" variant="quiet" onPress={signOut} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
});
