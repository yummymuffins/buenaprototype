import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuthSession } from '../src/lib/auth';

// Auth gate: send signed-in users to the coach, everyone else to sign-in.
export default function Index() {
  const { session, loading } = useAuthSession();

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return <Redirect href={session ? '/(app)/chat' : '/(auth)/sign-in'} />;
}
