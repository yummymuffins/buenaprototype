import { useEffect } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { initSentry } from '../src/lib/sentry';
import { getTimezone } from '../src/lib/time';
import { loadProfile } from '../src/features/profile/store';
import {
  ensureUpcomingSessions,
  markMissedSessions,
} from '../src/features/sessions/store';

initSentry();

export default function RootLayout() {
  useEffect(() => {
    // Keep the session log current on each launch: reconcile past misses first,
    // then top up upcoming scheduled sessions from the profile.
    (async () => {
      const profile = await loadProfile();
      await markMissedSessions(getTimezone(profile));
      if (profile) await ensureUpcomingSessions(profile);
    })();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      {/* On web, present the app inside a centered phone-sized frame. */}
      <View style={styles.page}>
        <View style={[styles.frame, isWeb && styles.webFrame]}>
          <Stack screenOptions={{ headerShown: false }} />
        </View>
      </View>
    </SafeAreaProvider>
  );
}

const isWeb = Platform.OS === 'web';

const styles = StyleSheet.create({
  page: {
    flex: 1,
    backgroundColor: isWeb ? '#0f1116' : '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  frame: { flex: 1, width: '100%', backgroundColor: '#fff' },
  webFrame: {
    width: 402,
    maxWidth: '100%',
    height: '100%',
    maxHeight: 874,
    borderRadius: 30,
    overflow: 'hidden',
    boxShadow: '0 12px 48px rgba(0,0,0,0.5)',
  } as any,
});
