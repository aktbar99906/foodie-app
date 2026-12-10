import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, TextField } from '@/components/ui';
import { isEmailValid, isPasswordValid, passwordRules } from '@/src/auth/validation';
import { useAuth } from '@/src/state/AuthStore';
import { colors } from '@/src/theme';

export default function Register() {
  const { register } = useAuth();
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [tried, setTried] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);

  const errors = {
    name: !name.trim() ? 'Enter your name.' : '',
    surname: !surname.trim() ? 'Enter your surname.' : '',
    email: !isEmailValid(email) ? 'Enter a valid email address.' : '',
    password: !isPasswordValid(password) ? 'The password does not meet the rules below.' : '',
    confirm: confirm !== password || !confirm ? 'The passwords do not match.' : '',
  };
  const valid = Object.values(errors).every((e) => !e);

  const submit = async () => {
    setTried(true);
    setError('');
    if (!valid) return;
    setBusy(true);
    const result = await register({ name, surname, email, password });
    setBusy(false);
    if (!result.ok) setError(result.error);
    else if (result.needsConfirm) setConfirmSent(true);
    // Otherwise the app switches to the main tabs automatically.
  };

  if (confirmSent) {
    return (
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content}>
        <Text style={styles.title}>Check your email</Text>
        <Text style={styles.body}>
          We sent a link to {email.trim()}. Open it to confirm your email, then sign in. If you can’t find it, look in Spam.
        </Text>
        <Button label="Go to sign in" onPress={() => router.replace('/sign-in')} />
      </ScrollView>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ backgroundColor: colors.background }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <TextField label="Name" value={name} onChangeText={setName} autoComplete="name" error={tried ? errors.name : ''} />
        <TextField label="Surname" value={surname} onChangeText={setSurname} autoComplete="family-name" error={tried ? errors.surname : ''} />
        <TextField
          label="Email"
          value={email}
          onChangeText={setEmail}
          placeholder="you@gmail.com"
          keyboardType="email-address"
          autoComplete="email"
          error={tried ? errors.email : ''}
        />
        <TextField label="Password" value={password} onChangeText={setPassword} secure autoComplete="new-password" error={tried ? errors.password : ''} />
        <View style={styles.rules}>
          {passwordRules.map((r) => {
            const ok = r.test(password);
            return (
              <Text key={r.id} style={[styles.rule, { color: ok ? colors.friend : colors.muted }]}>
                {ok ? '✓' : '•'} {r.label}
              </Text>
            );
          })}
        </View>
        <TextField label="Confirm password" value={confirm} onChangeText={setConfirm} secure autoComplete="new-password" error={tried ? errors.confirm : ''} />
        {!!error && <Text style={styles.error}>{error}</Text>}
        <Button label={busy ? 'Creating account…' : 'Create account'} onPress={submit} disabled={busy} />
        <Button label="I already have an account" variant="quiet" onPress={() => router.replace('/sign-in')} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 20, gap: 14, maxWidth: 480, width: '100%', alignSelf: 'center' },
  rules: { gap: 2, marginTop: -6 },
  rule: { fontSize: 13 },
  error: { color: '#B91C1C', fontSize: 14 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text },
  body: { fontSize: 15, color: colors.text, lineHeight: 21 },
});
