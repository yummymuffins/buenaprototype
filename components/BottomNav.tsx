import { Pressable, StyleSheet, Text, View } from 'react-native';

export type Tab = 'workout' | 'history' | 'settings';

const TABS: { key: Tab; label: string; icon: string }[] = [
  { key: 'workout', label: 'Workout', icon: '🏋️' },
  { key: 'history', label: 'History', icon: '📜' },
  { key: 'settings', label: 'Settings', icon: '⚙️' },
];

export default function BottomNav({
  activeTab,
  onChange,
}: {
  activeTab: Tab;
  onChange: (tab: Tab) => void;
}) {
  return (
    <View style={styles.bar}>
      {TABS.map((tab) => {
        const active = tab.key === activeTab;
        return (
          <Pressable
            key={tab.key}
            style={styles.item}
            onPress={() => onChange(tab.key)}
          >
            <Text style={[styles.icon, !active && styles.inactive]}>{tab.icon}</Text>
            <Text style={[styles.label, active ? styles.activeLabel : styles.inactive]}>
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const ACTIVE = '#1f2937';

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
    backgroundColor: '#fff',
    paddingBottom: 6,
    paddingTop: 8,
  },
  item: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  icon: { fontSize: 20 },
  label: { fontSize: 11, fontWeight: '600' },
  activeLabel: { color: ACTIVE },
  inactive: { opacity: 0.45 },
});
