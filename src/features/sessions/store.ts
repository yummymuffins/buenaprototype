import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Exercise, LocalSession, TimeOfDay, Weekday } from '../../types';
import { getTimezone, nowInTz, upcomingWorkoutDates } from '../../lib/time';

// The on-device session + completion log — the app's source of truth for what
// was scheduled and what was done. AsyncStorage now; maps onto the Supabase
// plan_sessions table later. All reads/writes go through here so notifications,
// history, and streaks share one honest record.

const KEY = 'sessions';

type ProfileLike = {
  workout_days?: Weekday[];
  preferred_time?: TimeOfDay;
  timezone?: string;
};

async function readAll(): Promise<LocalSession[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  try {
    return JSON.parse(raw) as LocalSession[];
  } catch {
    return [];
  }
}

async function writeAll(sessions: LocalSession[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(sessions));
}

export async function getSessions(): Promise<LocalSession[]> {
  return (await readAll()).sort((a, b) => a.date.localeCompare(b.date));
}

export async function getSession(date: string): Promise<LocalSession | undefined> {
  return (await readAll()).find((s) => s.date === date);
}

export async function getSessionsBetween(
  fromISO: string,
  toISO: string
): Promise<LocalSession[]> {
  return (await getSessions()).filter((s) => s.date >= fromISO && s.date <= toISO);
}

// Idempotently create `scheduled` records for each workout day in the horizon
// that doesn't already have one. Never touches existing (completed/missed) rows.
export async function ensureUpcomingSessions(
  profile: ProfileLike,
  horizonDays = 14
): Promise<LocalSession[]> {
  const days = profile.workout_days ?? [];
  if (days.length === 0) return getSessions();

  const tz = getTimezone(profile);
  const { dateISO: today } = nowInTz(tz);
  const time: TimeOfDay = profile.preferred_time ?? 'morning';

  const sessions = await readAll();
  const existing = new Set(sessions.map((s) => s.date));

  for (const { dateISO } of upcomingWorkoutDates(days, today, horizonDays)) {
    if (!existing.has(dateISO)) {
      sessions.push({
        id: `sess-${dateISO}`,
        date: dateISO,
        time,
        status: 'scheduled',
      });
      existing.add(dateISO);
    }
  }
  await writeAll(sessions);
  return getSessions();
}

// Data-driven drift reconciliation: any still-`scheduled` session in the past
// (relative to today in the user's tz) becomes `missed`. Run on app open.
export async function markMissedSessions(tz: string): Promise<LocalSession[]> {
  const { dateISO: today } = nowInTz(tz);
  const sessions = await readAll();
  let changed = false;
  for (const s of sessions) {
    if (s.status === 'scheduled' && s.date < today) {
      s.status = 'missed';
      changed = true;
    }
  }
  if (changed) await writeAll(sessions);
  return getSessions();
}

// Record a completed workout for `date` (creating the row if it's a bonus
// session that wasn't scheduled).
export async function completeSession(
  date: string,
  exercises?: Exercise[]
): Promise<LocalSession[]> {
  const sessions = await readAll();
  const existing = sessions.find((s) => s.date === date);
  const completedAt = new Date().toISOString();
  if (existing) {
    existing.status = 'completed';
    existing.completedAt = completedAt;
    if (exercises) existing.exercises = exercises;
  } else {
    sessions.push({
      id: `sess-${date}`,
      date,
      time: 'morning',
      status: 'completed',
      completedAt,
      exercises,
    });
  }
  await writeAll(sessions);
  return getSessions();
}
