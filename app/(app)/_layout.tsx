import { View, StyleSheet } from 'react-native';
import { Stack } from 'expo-router';
import BottomNav from '../../src/chat/BottomNav';

export default function AppLayout() {
  return (
    <View style={styles.flex}>
      <View style={styles.flex}>
        <Stack screenOptions={{ headerShown: false }} />
      </View>
      <BottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
