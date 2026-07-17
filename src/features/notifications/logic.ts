import type { LocalSession, TimeOfDay, Weekday } from '../../types';
import {
  addDaysISO,
  DEFAULT_TZ,
  getTimezone,
  nowInTz,
  TIME_OF_DAY_HOUR,
} from '../../lib/time';
import { missedCheckIn, proteinReminder, workoutReminder } from './messages';

// PURE notification decision-logic — computes WHAT to notify and WHEN, with no
// expo-notifications calls (delivery is a later phase). Fire times are expressed
// as calendar components in the user's timezone, which is unambiguous and maps
// directly onto a calendar notification trigger later.

export type FireAt = {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
  hour: number; // 0-23
  minute: number;
};

export type PlannedKind = 'reminder' | 'missed' | 'protein';

export type PlannedNotification = {
  id: string;
  kind: PlannedKind;
  title: string;
  body: string;
  fireAt: FireAt;
};

const MISSED_CHECKIN_HOUR = 9;
const QUIET_END_HOUR = 20; // don't fire after 8pm

type ProfileLike = {
  name?: string;
  workout_days?: Weekday[];
  preferred_time?: TimeOfDay;
  timezone?: string;
};

function fireAtFromDate(dateISO: string, hour: number, minute = 0): FireAt {
  const [year, month, day] = dateISO.split('-').map(Number);
  return { year, month, day, hour, minute };
}

function fireKey(f: FireAt): number {
  return (
    f.year * 1e8 + f.month * 1e6 + f.day * 1e4 + f.hour * 100 + f.minute
  );
}

function nowKey(tz: string, at?: Date): number {
  const { dateISO, hour, minute } = nowInTz(tz, at);
  return fireKey({ ...fireAtFromDate(dateISO, hour, minute) });
}

// Reminders + missed check-ins derived from the session log. Only future,
// still-`scheduled` sessions produce notifications; each yields a reminder at
// the preferred hour and a next-morning "missed" check-in (the delivery layer
// cancels the missed one when the session is completed).
export function plannedNotifications(
  profile: ProfileLike,
  sessions: LocalSession[],
  at?: Date
): PlannedNotification[] {
  const tz = getTimezone(profile);
  const name = profile.name || 'there';
  const floor = nowKey(tz, at);
  const out: PlannedNotification[] = [];

  for (const s of sessions) {
    if (s.status !== 'scheduled') continue;

    const remindAt = fireAtFromDate(s.date, TIME_OF_DAY_HOUR[s.time]);
    if (fireKey(remindAt) > floor) {
      const { title, body } = workoutReminder(name);
      out.push({ id: `remind-${s.date}`, kind: 'reminder', title, body, fireAt: remindAt });
    }

    const missedAt = fireAtFromDate(addDaysISO(s.date, 1), MISSED_CHECKIN_HOUR);
    if (fireKey(missedAt) > floor) {
      const { title, body } = missedCheckIn(name);
      out.push({ id: `missed-${s.date}`, kind: 'missed', title, body, fireAt: missedAt });
    }
  }

  return out.sort((a, b) => fireKey(a.fireAt) - fireKey(b.fireAt));
}

// One-off protein nudge ~1hr after finishing. Returns null if it would land
// after 8pm (quiet hours) — no late-night pings.
export function proteinNotification(
  profile: ProfileLike,
  completedAtISO: string,
  delayMs = 60 * 60 * 1000
): PlannedNotification | null {
  const tz = getTimezone(profile);
  const name = profile.name || 'there';
  const at = new Date(new Date(completedAtISO).getTime() + delayMs);
  const { dateISO, hour, minute } = nowInTz(tz, at);
  if (hour >= QUIET_END_HOUR || hour < 8) return null;

  const { title, body } = proteinReminder(name);
  return {
    id: `protein-${completedAtISO}`,
    kind: 'protein',
    title,
    body,
    fireAt: { ...fireAtFromDate(dateISO, hour, minute) },
  };
}

export { DEFAULT_TZ };
