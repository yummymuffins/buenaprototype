import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { ChatOption } from './types';
import { theme } from './theme';

// Big, high-contrast tap targets used throughout intake and check-ins so the
// user rarely has to type.
export default function TapOptions({
  options,
  onSelect,
}: {
  options: ChatOption[];
  onSelect: (option: ChatOption) => void;
}) {
  return (
    <View style={styles.wrap}>
      {options.map((opt) => (
        <Pressable
          key={opt.id}
          style={({ pressed }) => [styles.option, pressed && styles.pressed]}
          onPress={() => onSelect(opt)}
          accessibilityRole="button"
          accessibilityLabel={opt.label}
        >
          <Text style={styles.label}>{opt.label}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10, marginTop: 4, marginBottom: 8 },
  option: {
    minHeight: theme.minTap,
    justifyContent: 'center',
    paddingHorizontal: 18,
    borderRadius: theme.radius,
    borderWidth: 2,
    borderColor: theme.accent,
    backgroundColor: '#ffffff',
  },
  pressed: { backgroundColor: '#eef3ff' },
  label: { fontSize: theme.optionSize, fontWeight: '600', color: theme.accent },
});
