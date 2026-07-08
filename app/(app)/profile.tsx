import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { theme } from '../../src/chat/theme';
import {
  CONSIDERATION_OPTIONS,
  GOAL_OPTIONS,
  TIME_OPTIONS,
  WEEKDAYS,
} from '../../src/features/intake/intake-config';
import {
  loadProfile,
  newDraft,
  saveProfile,
  type ProfileDraft,
} from '../../src/features/profile/store';
import type { Consideration, Goal, TimeOfDay, Weekday } from '../../src/types';

export default function ProfileScreen() {
  const [draft, setDraft] = useState<ProfileDraft | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    loadProfile().then((p) => setDraft(p ?? newDraft({})));
  }, []);

  if (!draft) {
    return (
      <SafeAreaView style={styles.safe}>
        <Text style={styles.loading}>Loading…</Text>
      </SafeAreaView>
    );
  }

  function update(patch: Partial<ProfileDraft>) {
    setDraft((d) => (d ? { ...d, ...patch } : d));
    setSaved(false);
  }

  function toggleDay(day: Weekday) {
    const has = draft!.workout_days.includes(day);
    update({
      workout_days: has
        ? draft!.workout_days.filter((d) => d !== day)
        : [...draft!.workout_days, day],
    });
  }

  function toggleConsideration(value: Consideration) {
    let next = [...draft!.considerations];
    if (value === 'none') {
      next = next.includes('none') ? [] : ['none'];
    } else {
      next = next.filter((v) => v !== 'none');
      next = next.includes(value)
        ? next.filter((v) => v !== value)
        : [...next, value];
    }
    update({ considerations: next.length ? next : ['none'] });
  }

  async function onSave() {
    await saveProfile(draft!);
    setSaved(true);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Text style={styles.back}>‹ Back</Text>
        </Pressable>
        <Text style={styles.title}>Your Profile</Text>
        <View style={{ width: 54 }} />
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.label}>What should I call you?</Text>
        <TextInput
          style={styles.input}
          value={draft.name}
          onChangeText={(t) => update({ name: t })}
          placeholder="Your name"
          placeholderTextColor={theme.muted}
        />

        <Text style={styles.label}>Your goal</Text>
        {GOAL_OPTIONS.map((o) => (
          <SelectRow
            key={o.id}
            label={o.label}
            selected={draft.goal === (o.value as Goal)}
            onPress={() => update({ goal: o.value as Goal })}
          />
        ))}

        <Text style={styles.label}>Workout days</Text>
        <View style={styles.dayRow}>
          {WEEKDAYS.map((d, i) => {
            const on = draft.workout_days.includes(d.key);
            return (
              <Pressable
                key={`${d.key}-${i}`}
                style={[styles.day, on && styles.dayOn]}
                onPress={() => toggleDay(d.key)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
              >
                <Text style={[styles.dayText, on && styles.dayTextOn]}>{d.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={styles.label}>Preferred time</Text>
        {TIME_OPTIONS.map((o) => (
          <SelectRow
            key={o.id}
            label={o.label}
            selected={draft.preferred_time === (o.value as TimeOfDay)}
            onPress={() => update({ preferred_time: o.value as TimeOfDay })}
          />
        ))}

        <Text style={styles.label}>Anything to keep in mind?</Text>
        {CONSIDERATION_OPTIONS.map((o) => (
          <SelectRow
            key={o.id}
            label={o.label}
            selected={draft.considerations.includes(o.value as Consideration)}
            onPress={() => toggleConsideration(o.value as Consideration)}
          />
        ))}

        <Pressable style={styles.save} onPress={onSave}>
          <Text style={styles.saveText}>{saved ? 'Saved ✓' : 'Save changes'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function SelectRow({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      style={[styles.row, selected && styles.rowOn]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.rowText, selected && styles.rowTextOn]}>{label}</Text>
      {selected && <Text style={styles.check}>✓</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: theme.bg },
  loading: { padding: 24, fontSize: theme.bodySize, color: theme.muted },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: theme.border,
  },
  back: { color: theme.accent, fontSize: 17, fontWeight: '600', width: 54 },
  title: { fontSize: 17, fontWeight: '700', color: theme.coachText },
  body: { padding: 16, gap: 8, paddingBottom: 40 },
  label: {
    fontSize: 15,
    fontWeight: '700',
    color: theme.muted,
    marginTop: 18,
    marginBottom: 4,
  },
  input: {
    minHeight: theme.minTap,
    backgroundColor: '#fff',
    borderRadius: theme.radius,
    borderWidth: 1,
    borderColor: theme.border,
    paddingHorizontal: 16,
    fontSize: theme.bodySize,
    color: theme.coachText,
  },
  row: {
    minHeight: theme.minTap,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderRadius: theme.radius,
    borderWidth: 2,
    borderColor: theme.border,
    backgroundColor: '#fff',
  },
  rowOn: { borderColor: theme.accent, backgroundColor: '#eef3ff' },
  rowText: { fontSize: theme.optionSize, color: theme.coachText },
  rowTextOn: { color: theme.accent, fontWeight: '700' },
  check: { color: theme.accent, fontWeight: '800', fontSize: 18 },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 2 },
  day: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  dayOn: { backgroundColor: theme.accent },
  dayText: { fontSize: 18, fontWeight: '700', color: theme.accent },
  dayTextOn: { color: '#fff' },
  save: {
    minHeight: theme.minTap,
    borderRadius: theme.radius,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 28,
  },
  saveText: { color: '#fff', fontWeight: '700', fontSize: theme.optionSize },
});
