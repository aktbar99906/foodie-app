import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as Linking from 'expo-linking';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { isEmailValid, isPasswordValid, normalizeEmail } from '../auth/validation';
import { supabase } from '../backend/client';
import { ME } from '../data/sample';

// Two modes:
// - Supabase (when the app has its keys): real accounts on the server, passwords stored
//   securely there, real confirmation and password-reset emails. You stay signed in.
// - Local demo (no keys, e.g. the phone-frame artifact): accounts live only on this device,
//   and every launch starts signed out.
const ACCOUNTS_KEY = 'foodie-app/accounts/v1';
const SESSION_KEY = 'foodie-app/session/v1';

export type Account = { name: string; surname: string; email: string; passwordHash: string; salt: string };
export type PublicAccount = Omit<Account, 'passwordHash' | 'salt'> & { id: string };

type Result = { ok: true } | { ok: false; error: string };

type Auth = {
  ready: boolean;
  user: PublicAccount | null;
  // Supabase only: true after opening a password-reset link, until a new password is saved.
  recovering: boolean;
  // needsConfirm: the account was made, but the person must click the link in the email first.
  register: (input: { name: string; surname: string; email: string; password: string }) => Promise<Result & { needsConfirm?: boolean }>;
  signIn: (email: string, password: string) => Promise<Result>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<Result>;
  setNewPassword: (password: string) => Promise<Result>;
};

const hash = (password: string, salt: string) =>
  Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`);

async function loadAccounts(): Promise<Account[]> {
  try {
    return JSON.parse((await AsyncStorage.getItem(ACCOUNTS_KEY)) ?? '[]');
  } catch {
    return [];
  }
}

// Every local demo account plays the sample user "me", so the sample data lines up.
const toPublic = ({ name, surname, email }: Account): PublicAccount => ({ id: ME, name, surname, email });

type SupaUser = { id: string; email?: string; user_metadata?: Record<string, unknown> };
const fromSupabase = (u: SupaUser): PublicAccount => ({
  id: u.id,
  email: u.email ?? '',
  name: String(u.user_metadata?.name ?? ''),
  surname: String(u.user_metadata?.surname ?? ''),
});

// Supabase's own messages are technical; say the common ones plainly.
function friendly(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login')) return 'Email or password is wrong.';
  if (m.includes('email not confirmed')) return 'Please confirm your email first: open the link we sent you.';
  if (m.includes('already registered')) return 'An account with this email already exists. Try signing in.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many tries. Please wait a few minutes and try again.';
  if (m.includes('network') || m.includes('fetch')) return 'Could not reach the server. Check your internet connection.';
  return message;
}

// Where the links in confirmation and reset emails should open the app.
const appLink = () => (typeof window !== 'undefined' && window.location ? window.location.origin : Linking.createURL('/'));

// Phones: the link opens foodieapp://#access_token=...&refresh_token=... ; sign in with those.
async function sessionFromLink(url: string | null) {
  if (!supabase || !url || !url.includes('access_token')) return;
  const params = new URLSearchParams(url.split('#')[1] ?? url.split('?')[1] ?? '');
  const access_token = params.get('access_token');
  const refresh_token = params.get('refresh_token');
  if (access_token && refresh_token) await supabase.auth.setSession({ access_token, refresh_token });
}

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  return supabase ? <CloudAuthProvider>{children}</CloudAuthProvider> : <LocalAuthProvider>{children}</LocalAuthProvider>;
}

function CloudAuthProvider({ children }: { children: ReactNode }) {
  const sb = supabase!;
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<PublicAccount | null>(null);
  const [recovering, setRecovering] = useState(false);

  useEffect(() => {
    sb.auth
      .getSession()
      .then(({ data }) => setUser(data.session ? fromSupabase(data.session.user) : null))
      .finally(() => setReady(true));
    const { data } = sb.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      if (event === 'SIGNED_OUT') setRecovering(false);
      // Only change the user when it really changes, so token refreshes don't reload the app.
      setUser((cur) => {
        const next = session ? fromSupabase(session.user) : null;
        return cur?.id === next?.id && cur?.name === next?.name ? cur : next;
      });
    });
    Linking.getInitialURL().then(sessionFromLink).catch(() => {});
    const sub = Linking.addEventListener('url', ({ url }) => {
      sessionFromLink(url).catch(() => {});
    });
    return () => {
      data.subscription.unsubscribe();
      sub.remove();
    };
  }, [sb]);

  const register = useCallback<Auth['register']>(
    async ({ name, surname, email, password }) => {
      const cleanEmail = normalizeEmail(email);
      if (!name.trim() || !surname.trim()) return { ok: false, error: 'Please enter your name and surname.' };
      if (!isEmailValid(cleanEmail)) return { ok: false, error: 'Please enter a valid email address.' };
      if (!isPasswordValid(password)) return { ok: false, error: 'The password does not meet the rules.' };
      const { data, error } = await sb.auth.signUp({
        email: cleanEmail,
        password,
        options: { data: { name: name.trim(), surname: surname.trim() }, emailRedirectTo: appLink() },
      });
      if (error) return { ok: false, error: friendly(error.message) };
      // With "Confirm email" on, Supabase returns no session (and, for a taken email, a user with no identities).
      if (data.user && data.user.identities?.length === 0) {
        return { ok: false, error: 'An account with this email already exists. Try signing in.' };
      }
      return data.session ? { ok: true } : { ok: true, needsConfirm: true };
    },
    [sb],
  );

  const signIn = useCallback<Auth['signIn']>(
    async (email, password) => {
      const { error } = await sb.auth.signInWithPassword({ email: normalizeEmail(email), password });
      return error ? { ok: false, error: friendly(error.message) } : { ok: true };
    },
    [sb],
  );

  const signOut = useCallback(async () => {
    await sb.auth.signOut();
    setUser(null);
  }, [sb]);

  const requestPasswordReset = useCallback<Auth['requestPasswordReset']>(
    async (email) => {
      if (!isEmailValid(email)) return { ok: false, error: 'Please enter a valid email address.' };
      const { error } = await sb.auth.resetPasswordForEmail(normalizeEmail(email), { redirectTo: appLink() });
      return error ? { ok: false, error: friendly(error.message) } : { ok: true };
    },
    [sb],
  );

  const setNewPassword = useCallback<Auth['setNewPassword']>(
    async (password) => {
      if (!isPasswordValid(password)) return { ok: false, error: 'The password does not meet the rules.' };
      const { error } = await sb.auth.updateUser({ password });
      if (error) return { ok: false, error: friendly(error.message) };
      setRecovering(false);
      return { ok: true };
    },
    [sb],
  );

  const value = useMemo(
    () => ({ ready, user, recovering, register, signIn, signOut, requestPasswordReset, setNewPassword }),
    [ready, user, recovering, register, signIn, signOut, requestPasswordReset, setNewPassword],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

function LocalAuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<PublicAccount | null>(null);

  // Every app launch starts signed out, so the Sign in screen always shows first.
  // (Testing choice; a remembered session can come back later.)
  useEffect(() => {
    AsyncStorage.removeItem(SESSION_KEY)
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const register = useCallback<Auth['register']>(async ({ name, surname, email, password }) => {
    const cleanEmail = normalizeEmail(email);
    if (!name.trim() || !surname.trim()) return { ok: false, error: 'Please enter your name and surname.' };
    if (!isEmailValid(cleanEmail)) return { ok: false, error: 'Please enter a valid email address.' };
    if (!isPasswordValid(password)) return { ok: false, error: 'The password does not meet the rules.' };
    const accounts = await loadAccounts();
    if (accounts.some((a) => a.email === cleanEmail)) {
      return { ok: false, error: 'An account with this email already exists. Try signing in.' };
    }
    const salt = Crypto.randomUUID();
    const account: Account = {
      name: name.trim(),
      surname: surname.trim(),
      email: cleanEmail,
      salt,
      passwordHash: await hash(password, salt),
    };
    await AsyncStorage.setItem(ACCOUNTS_KEY, JSON.stringify([...accounts, account]));
    await AsyncStorage.setItem(SESSION_KEY, cleanEmail);
    setUser(toPublic(account));
    return { ok: true };
  }, []);

  const signIn = useCallback<Auth['signIn']>(async (email, password) => {
    const cleanEmail = normalizeEmail(email);
    const account = (await loadAccounts()).find((a) => a.email === cleanEmail);
    // Same message for both cases so nobody can probe which emails have accounts.
    if (!account || (await hash(password, account.salt)) !== account.passwordHash) {
      return { ok: false, error: 'Email or password is wrong.' };
    }
    await AsyncStorage.setItem(SESSION_KEY, cleanEmail);
    setUser(toPublic(account));
    return { ok: true };
  }, []);

  const signOut = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, []);

  const requestPasswordReset = useCallback<Auth['requestPasswordReset']>(async (email) => {
    if (!isEmailValid(email)) return { ok: false, error: 'Please enter a valid email address.' };
    // Local demo: no email is sent.
    return { ok: true };
  }, []);

  const setNewPassword = useCallback<Auth['setNewPassword']>(async () => ({ ok: false, error: 'Not available in the demo.' }), []);

  const value = useMemo(
    () => ({ ready, user, recovering: false, register, signIn, signOut, requestPasswordReset, setNewPassword }),
    [ready, user, register, signIn, signOut, requestPasswordReset, setNewPassword],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const auth = useContext(Ctx);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
}
