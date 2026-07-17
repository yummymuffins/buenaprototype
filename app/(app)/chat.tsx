import { KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import ChatList from '../../src/chat/ChatList';
import Composer from '../../src/chat/Composer';
import { theme } from '../../src/chat/theme';
import { useAnnaChat } from '../../src/features/coach/useAnnaChat';

export default function ChatScreen() {
  const { messages, typing, onSubmitText } = useAnnaChat();

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>A</Text>
        </View>
        <View style={styles.headerText}>
          <Text style={styles.name}>Anna</Text>
          <Text style={styles.status}>{typing ? 'typing…' : 'your coach · online'}</Text>
        </View>
        <Pressable
          style={styles.profileBtn}
          onPress={() => router.push('/(app)/profile')}
          accessibilityRole="button"
          accessibilityLabel="Profile"
        >
          <Text style={styles.profileBtnText}>Profile</Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ChatList messages={messages} active={false} onSelect={() => {}} />
        <Composer placeholder="Message Anna…" onSubmit={onSubmitText} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#eef3ff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '800', color: theme.accent },
  headerText: { flex: 1 },
  name: { fontSize: 17, fontWeight: '700', color: theme.coachText },
  status: { fontSize: 13, color: theme.muted },
  profileBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#eef3ff',
  },
  profileBtnText: { color: theme.accent, fontWeight: '700', fontSize: 14 },
});
