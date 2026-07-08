import { useEffect, useRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import MessageBubble from './MessageBubble';
import TapOptions from './TapOptions';
import type { ChatMessage, ChatOption } from './types';
import { theme } from './theme';

// Renders the conversation. Tap options only render under the LAST message and
// only while `active` (i.e. we're waiting on the user), so history stays clean.
export default function ChatList({
  messages,
  active,
  onSelect,
}: {
  messages: ChatMessage[];
  active: boolean;
  onSelect: (option: ChatOption) => void;
}) {
  const ref = useRef<FlatList<ChatMessage>>(null);

  useEffect(() => {
    const t = setTimeout(() => ref.current?.scrollToEnd({ animated: true }), 50);
    return () => clearTimeout(t);
  }, [messages]);

  const lastId = messages[messages.length - 1]?.id;

  return (
    <FlatList
      ref={ref}
      data={messages}
      keyExtractor={(m) => m.id}
      contentContainerStyle={styles.content}
      renderItem={({ item }) => {
        const showOptions =
          active && item.id === lastId && !!item.options?.length;
        return (
          <View>
            <MessageBubble message={item} />
            {showOptions && (
              <TapOptions options={item.options!} onSelect={onSelect} />
            )}
          </View>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, backgroundColor: theme.bg, flexGrow: 1 },
});
