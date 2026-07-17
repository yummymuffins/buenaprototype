import type { ExpoConfig } from 'expo/config';

// Only PUBLISHABLE values are exposed to the client here:
//   - Supabase project URL + anon (publishable) key
//   - Sentry DSN
// The Anthropic API key and any other secrets NEVER live in the app. They are
// set as Supabase Edge Function secrets (see docs/SETUP.md). Do not add secrets
// to `extra` or use EXPO_PUBLIC_ for them — everything here ships in the bundle.

const config: ExpoConfig = {
  name: 'Buena Coach',
  slug: 'buena-coach',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'buenacoach',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.buena.coach',
    usesAppleSignIn: true,
  },
  android: {
    package: 'com.buena.coach',
  },
  web: {
    bundler: 'metro',
    output: 'single',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-apple-authentication',
    [
      'expo-notifications',
      {
        // icon/color can be added once assets exist
      },
    ],
    '@sentry/react-native',
    'expo-video',
  ],
  experiments: {
    typedRoutes: true,
  },
  extra: {
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',
    sentryDsn: process.env.EXPO_PUBLIC_SENTRY_DSN ?? '',
    eas: {
      // projectId: set by `eas init`
    },
  },
};

export default config;
