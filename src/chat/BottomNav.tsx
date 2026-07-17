import { StyleSheet, Text, View } from 'react-native';
import { theme } from './theme';

// App footer. Only "Coach" is active for now; the rest are placeholders and are
// intentionally not tappable.
const TABS = [
  { key: 'coach', icon: '💬', label: 'Coach', active: true },
  { key: 'workouts', icon: '🏋️', label: 'Workouts' },
  { key: 'progress', icon: '📈', label: 'Progress' },
  { key: 'you', icon: '👤', label: 'You' },
];

export default function BottomNav() {
  return (
    <View style={styles.bar}>
      {TABS.map((t) => (
        <View key={t.key} style={styles.tab}>
          <Text style={[styles.icon, !t.active && styles.dim]}>{t.icon}</Text>
          <Text style={[styles.label, t.active ? styles.active : styles.dim]}>
            {t.label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: theme.border,
    paddingTop: 8,
    paddingBottom: 10,
  },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3 },
  icon: { fontSize: 20 },
  label: { fontSize: 11, fontWeight: '700' },
  active: { color: theme.accent },
  dim: { opacity: 0.35, color: theme.muted },
});
