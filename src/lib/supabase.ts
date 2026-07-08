import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { config, isSupabaseConfigured } from './config';

// Client-side Supabase client. Uses the PUBLISHABLE anon key only — never the
// service role key. Row Level Security (see 0001_init.sql) is what actually
// protects each user's data. All privileged logic lives in Edge Functions.
//
// If env isn't set yet, we still create a client with placeholder values so the
// app boots (and the auth screen renders); calls will fail clearly until the
// developer fills in .env. See `isSupabaseConfigured`.
export const supabase = createClient(
  config.supabaseUrl || 'https://placeholder.supabase.co',
  config.supabaseAnonKey || 'placeholder-anon-key',
  {
    auth: {
      // AsyncStorage persistence is native-only; on web supabase-js uses
      // localStorage automatically.
      storage: Platform.OS === 'web' ? undefined : AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  }
);

export { isSupabaseConfigured };
