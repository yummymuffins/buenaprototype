import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Avatar from '../components/Avatar';
import { Trainer, TrainerId, TRAINERS } from '../trainer';

export default function SettingsScreen({
  selectedTrainerId,
  onSelectTrainer,
}: {
  selectedTrainerId: TrainerId;
  onSelectTrainer: (id: TrainerId) => void;
}) {
  const trainers: Trainer[] = [TRAINERS.sarah, TRAINERS.brad];

  return (
    <View style={styles.flex}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Settings</Text>
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.sectionLabel}>YOUR TRAINER</Text>
        <View style={styles.card}>
          {trainers.map((t, i) => {
            const selected = t.id === selectedTrainerId;
            return (
              <Pressable
                key={t.id}
                style={[styles.row, i > 0 && styles.rowBorder]}
                onPress={() => onSelectTrainer(t.id)}
              >
                <Avatar trainer={t} size={44} />
                <View style={styles.rowText}>
                  <Text style={styles.name}>{t.name}</Text>
                  <Text style={styles.role}>
                    {t.id === 'sarah' ? 'Strength & conditioning' : 'Powerlifting coach'}
                  </Text>
                </View>
                {selected && <Text style={styles.check}>✓</Text>}
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.hint}>
          Pick who coaches you. Your trainer's photo and voice update across the app.
        </Text>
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
  body: { padding: 16 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#9ca3af',
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  rowBorder: { borderTopWidth: 1, borderTopColor: '#f1f3f5' },
  rowText: { flex: 1 },
  name: { fontSize: 16, fontWeight: '700', color: '#111827' },
  role: { fontSize: 13, color: '#6b7280', marginTop: 2 },
  check: { fontSize: 20, fontWeight: '800', color: '#3a86ff' },
  hint: { fontSize: 13, color: '#9ca3af', marginTop: 12, marginLeft: 4 },
});
