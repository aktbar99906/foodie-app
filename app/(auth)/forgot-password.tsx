import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';

import { Button, TextField } from '@/components/ui';
import { cloudEnabled } from '@/src/backend/client';
import { useAuth } from '@/src/state/AuthStore';
import { colors } from '@/src/theme';

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const submit = async () => {
    setError('');
    const result = await requestPasswordReset(email);
    if (result.ok) setSent(true);
    else setError(result.error);
  };

  return (
    <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {sent ? (
        <>
          <Text style={styles.title}>Check your email</Text>
          <Text style={styles.body}>
            If an account exists for {email.trim()}, we have sent a link to reset the password.
          </Text>
          {!cloudEnabled && <Text style={styles.note}>Demo version: no email is sent. Reset emails work in the online version.</Text>}
          <Button label="Back to sign in" onPress={() => router.back()} />
        </>
      ) : (
        <>
          <Text style={styles.body}>Enter the email you registered with and we will send you a link to set a new password.</Text>
          <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoComplete="email" error={error} />
          <Button label="Send reset link" onPress={submit} />
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, color: colors.text, lineHeight: 21 },
  note: { fontSize: 13, color: colors.muted },
});
