import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let instance: SupabaseClient | null | undefined;

/** Returns null when Supabase env vars are missing; callers must no-op on null. */
export function getSupabase(): SupabaseClient | null {
  if (instance === undefined) {
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
    const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    instance = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  }
  return instance;
}
