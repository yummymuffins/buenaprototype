import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { theme } from './theme';

// Text input, only shown for the rare typed step (name). Kept large and simple.
export default function Composer({
  placeholder,
  onSubmit,
}: {
  placeholder: string;
  onSubmit: (text: string) => void;
}) {
  const [value, setValue] = useState('');
  const canSend = value.trim().length > 0;

  function submit() {
    if (!canSend) return;
    onSubmit(value.trim());
    setValue('');
  }

  return (
    <View style={styles.row}>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={setValue}
        placeholder={placeholder}
        placeholderTextColor={theme.muted}
        onSubmitEditing={submit}
        returnKeyType="done"
        autoFocus
      />
      <Pressable
        style={[styles.send, !canSend && styles.disabled]}
        onPress={submit}
        disabled={!canSend}
      >
        <Text style={styles.sendText}>Send</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: theme.border,
    backgroundColor: '#fff',
  },
  input: {
    flex: 1,
    minHeight: theme.minTap,
    backgroundColor: '#f1f3f5',
    borderRadius: theme.radius,
    paddingHorizontal: 16,
    fontSize: theme.bodySize,
    color: theme.coachText,
  },
  send: {
    minHeight: theme.minTap,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: theme.radius,
    backgroundColor: theme.accent,
  },
  disabled: { backgroundColor: '#a9bdf0' },
  sendText: { color: '#fff', fontWeight: '700', fontSize: theme.optionSize },
});
