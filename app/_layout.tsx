import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { initSentry } from '../src/lib/sentry';

initSentry();

export default function RootLayout() {
  useEffect(() => {
    // Place for one-time app bootstrap (e.g. push registration) later.
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false }} />
    </SafeAreaProvider>
  );
}
