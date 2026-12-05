import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { isEmailValid, isPasswordValid, normalizeEmail } from '../auth/validation';

// TEMPORARY: accounts live only on this device so the screens can be tested.
// Phase 2 moves this to Supabase Auth, which stores passwords securely on the
// server and sends real password-reset emails.
const ACCOUNTS_KEY = 'foodie-app/accounts/v1';
const SESSION_KEY = 'foodie-app/session/v1';

export type Account = { name: string; surname: string; email: string; passwordHash: string; salt: string };
export type PublicAccount = Omit<Account, 'passwordHash' | 'salt'>;

type Result = { ok: true } | { ok: false; error: string };

type Auth = {
  ready: boolean;
  user: PublicAccount | null;
  register: (input: { name: string; surname: string; email: string; password: string }) => Promise<Result>;
  signIn: (email: string, password: string) => Promise<Result>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<Result>;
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

const toPublic = ({ name, surname, email }: Account): PublicAccount => ({ name, surname, email });

const Ctx = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<PublicAccount | null>(null);

  useEffect(() => {
    (async () => {
      const email = await AsyncStorage.getItem(SESSION_KEY);
      if (email) {
        const account = (await loadAccounts()).find((a) => a.email === email);
        if (account) setUser(toPublic(account));
      }
      setReady(true);
    })().catch(() => setReady(true));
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
    // Phase 2: Supabase sends the reset email here.
    return { ok: true };
  }, []);

  const value = useMemo(
    () => ({ ready, user, register, signIn, signOut, requestPasswordReset }),
    [ready, user, register, signIn, signOut, requestPasswordReset],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const auth = useContext(Ctx);
  if (!auth) throw new Error('useAuth must be used inside AuthProvider');
  return auth;
}
