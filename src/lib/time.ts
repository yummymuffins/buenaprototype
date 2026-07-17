import type { TimeOfDay, Weekday } from '../types';

// Time service. PURE — no React Native imports — so it runs under plain Node for
// tests. Everything is computed in a target IANA timezone, defaulting to US
// Pacific for now (per-user timezone comes from the profile later).

export const DEFAULT_TZ = 'America/Los_Angeles';

export function getTimezone(profile?: { timezone?: string } | null): string {
  return profile?.timezone || DEFAULT_TZ;
}

const WEEKDAY_KEYS: Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

// The clock hour a preferred_time bucket schedules at.
export const TIME_OF_DAY_HOUR: Record<TimeOfDay, number> = {
  morning: 8,
  midday: 12,
  afternoon: 15,
  evening: 18,
};

// Current wall-clock parts in the given timezone.
export function nowInTz(
  tz: string = DEFAULT_TZ,
  at: Date = new Date()
): { hour: number; minute: number; weekday: Weekday; dateISO: string } {
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    weekday: 'short',
  });
  const parts = Object.fromEntries(
    fmt.formatToParts(at).map((p) => [p.type, p.value])
  ) as Record<string, string>;
  const wd = parts.weekday.toLowerCase().slice(0, 3) as Weekday;
  // Intl can emit "24" for midnight in hour23; normalize to 0.
  const hour = Number(parts.hour) % 24;
  return {
    hour,
    minute: Number(parts.minute),
    weekday: wd,
    dateISO: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

export function timeOfDay(tz: string = DEFAULT_TZ, at?: Date): TimeOfDay {
  const { hour } = nowInTz(tz, at);
  if (hour < 12) return 'morning';
  if (hour < 15) return 'midday';
  if (hour < 18) return 'afternoon';
  return 'evening';
}

export function greeting(tz: string = DEFAULT_TZ, at?: Date): string {
  const { hour } = nowInTz(tz, at);
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

// Is the current local time within [startHour, endHour)? Used as the 8am–8pm
// outreach quiet-hours guard.
export function isWithinWindow(
  tz: string = DEFAULT_TZ,
  startHour = 8,
  endHour = 20,
  at?: Date
): boolean {
  const { hour } = nowInTz(tz, at);
  return hour >= startHour && hour < endHour;
}

// --- Date helpers (work on 'YYYY-MM-DD' strings, timezone-agnostic) ---

export function addDaysISO(dateISO: string, days: number): string {
  const d = new Date(dateISO + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function weekdayOfISO(dateISO: string): Weekday {
  const d = new Date(dateISO + 'T00:00:00Z');
  return WEEKDAY_KEYS[d.getUTCDay()];
}

// The dated occurrences of `workoutDays` starting from `fromISO` (inclusive)
// across the next `days` calendar days, in chronological order.
export function upcomingWorkoutDates(
  workoutDays: Weekday[],
  fromISO: string,
  days = 14
): { dateISO: string; weekday: Weekday }[] {
  const set = new Set(workoutDays);
  const out: { dateISO: string; weekday: Weekday }[] = [];
  for (let i = 0; i < days; i++) {
    const dateISO = addDaysISO(fromISO, i);
    const weekday = weekdayOfISO(dateISO);
    if (set.has(weekday)) out.push({ dateISO, weekday });
  }
  return out;
}
