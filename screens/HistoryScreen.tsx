import { ScrollView, StyleSheet, Text, View } from 'react-native';
import Avatar from '../components/Avatar';
import { Trainer } from '../trainer';

// Static demo data — clearly placeholder past sessions.
const SESSIONS = [
  { id: '1', title: 'Chest Day', detail: 'Pushups + Bench 135×3×8', date: 'Jun 28' },
  { id: '2', title: 'Push Day', detail: 'Overhead press + dips', date: 'Jun 25' },
  { id: '3', title: 'Leg Day', detail: 'Squats 185×5×5', date: 'Jun 23' },
];

export default function HistoryScreen({ trainer }: { trainer: Trainer }) {
  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>History</Text>
      </View>
      <ScrollView contentContainerStyle={styles.list}>
        {SESSIONS.map((s) => (
          <View key={s.id} style={styles.row}>
            <Avatar trainer={trainer} size={44} />
            <View style={styles.rowText}>
              <Text style={styles.title}>{s.title}</Text>
              <Text style={styles.detail}>{s.detail}</Text>
            </View>
            <Text style={styles.date}>{s.date}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#1f2937',
  },
  headerTitle: { color: '#fff', fontSize: 18, fontWeight: '700' },
  list: { padding: 16, gap: 12 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    padding: 14,
  },
  rowText: { flex: 1 },
  title: { fontSize: 16, fontWeight: '700', color: '#111827' },
  detail: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  date: { fontSize: 13, color: '#9ca3af', fontWeight: '600' },
});
