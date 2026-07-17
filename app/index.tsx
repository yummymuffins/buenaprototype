import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuthSession } from '../src/lib/auth';
import { AUTH_ENABLED } from '../src/lib/config';

// Auth gate. While AUTH_ENABLED is off we skip sign-in entirely and open the
// coach on local data. When it's on, signed-in users go to the coach and
// everyone else to sign-in.
export default function Index() {
  const { session, loading } = useAuthSession();

  // Auth disabled for now — straight into the app, no account needed.
  if (!AUTH_ENABLED) return <Redirect href="/(app)/chat" />;

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <Redirect href={session ? '/(app)/chat' : '/(auth)/sign-in'} />;
}
