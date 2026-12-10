// Supabase connection. Turned on by EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_ANON_KEY
// (see .env.example). Without them the app runs as before: a local demo with sample users,
// where everything is saved only on this device. The phone-frame artifact uses that mode,
// because its page is not allowed to reach outside servers.
import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').trim();
// The "anon" key, or the newer "publishable" key (sb_publishable_...). Both are safe in the app:
// the database rules (RLS) decide what each person may read and write.
const KEY = (process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '').trim();

export const supabase: SupabaseClient | null =
  URL && KEY
    ? createClient(URL, KEY, {
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          // On the web, password-reset and email-confirm links come back with the session in the URL.
          detectSessionInUrl: Platform.OS === 'web',
        },
      })
    : null;

export const cloudEnabled = supabase !== null;

// On phones, refresh the sign-in token only while the app is open.
if (supabase && Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
