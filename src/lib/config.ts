import Constants from 'expo-constants';

// Publishable config surfaced from app.config.ts `extra`. Never read secrets here.
type Extra = {
  supabaseUrl: string;
  supabaseAnonKey: string;
  sentryDsn: string;
};

const extra = (Constants.expoConfig?.extra ?? {}) as Partial<Extra>;

export const config = {
  supabaseUrl: extra.supabaseUrl ?? '',
  supabaseAnonKey: extra.supabaseAnonKey ?? '',
  sentryDsn: extra.sentryDsn ?? '',
};

export const isSupabaseConfigured =
  config.supabaseUrl.length > 0 && config.supabaseAnonKey.length > 0;
