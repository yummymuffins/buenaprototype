import { StyleSheet, Text, View } from 'react-native';
import type { ChatMessage } from './types';
import { theme } from './theme';
import VideoPlayer from './VideoPlayer';

export default function MessageBubble({ message }: { message: ChatMessage }) {
  const isCoach = message.role === 'coach';

  if (message.kind === 'video' && message.videoUri) {
    return (
      <View style={[styles.row, isCoach ? styles.rowLeft : styles.rowRight]}>
        <View>
          <VideoPlayer uri={message.videoUri} />
          {message.body ? (
            <Text style={[styles.caption, isCoach ? styles.coachText : styles.userText]}>
              {message.body}
            </Text>
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.row, isCoach ? styles.rowLeft : styles.rowRight]}>
      <View style={[styles.bubble, isCoach ? styles.coach : styles.user]}>
        <Text style={[styles.text, isCoach ? styles.coachText : styles.userText]}>
          {message.body}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', marginBottom: 10 },
  rowLeft: { justifyContent: 'flex-start' },
  rowRight: { justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '84%',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: theme.radius,
  },
  coach: {
    backgroundColor: theme.coachBubble,
    borderBottomLeftRadius: 6,
    borderWidth: 1,
    borderColor: theme.border,
  },
  user: { backgroundColor: theme.userBubble, borderBottomRightRadius: 6 },
  text: { fontSize: theme.bodySize, lineHeight: theme.bodyLine },
  caption: { fontSize: 13, color: theme.muted, marginTop: 6, maxWidth: 240 },
  coachText: { color: theme.coachText },
  userText: { color: theme.userText },
});
