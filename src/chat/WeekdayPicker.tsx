import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Weekday } from '../types';
import { WEEKDAYS } from '../features/intake/intake-config';
import { theme } from './theme';

// Row of 7 circular S M T W T F S toggles + a Done button. Self-contained
// selection state; calls onSubmit with the chosen days when Done is tapped.
// `initial` pre-selects days (used by the Profile editor).
export default function WeekdayPicker({
  onSubmit,
  initial = [],
  doneLabel = 'Done',
}: {
  onSubmit: (days: Weekday[]) => void;
  initial?: Weekday[];
  doneLabel?: string;
}) {
  const [selected, setSelected] = useState<Weekday[]>(initial);

  function toggle(day: Weekday) {
    setSelected((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  }

  const canSubmit = selected.length > 0;

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        {WEEKDAYS.map((d, i) => {
          const on = selected.includes(d.key);
          return (
            <Pressable
              key={`${d.key}-${i}`}
              style={[styles.chip, on && styles.chipOn]}
              onPress={() => toggle(d.key)}
              accessibilityRole="button"
              accessibilityLabel={d.key}
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{d.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Pressable
        style={[styles.done, !canSubmit && styles.doneDisabled]}
        onPress={() => canSubmit && onSubmit(selected)}
        disabled={!canSubmit}
      >
        <Text style={styles.doneText}>{doneLabel}</Text>
      </Pressable>
    </View>
  );
}

const CHIP = 46;

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: theme.border,
    backgroundColor: '#fff',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between' },
  chip: {
    width: CHIP,
    height: CHIP,
    borderRadius: CHIP / 2,
    borderWidth: 2,
    borderColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  chipOn: { backgroundColor: theme.accent },
  chipText: { fontSize: 18, fontWeight: '700', color: theme.accent },
  chipTextOn: { color: '#fff' },
  done: {
    minHeight: theme.minTap,
    borderRadius: theme.radius,
    backgroundColor: theme.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneDisabled: { backgroundColor: '#a9bdf0' },
  doneText: { color: '#fff', fontWeight: '700', fontSize: theme.optionSize },
});
