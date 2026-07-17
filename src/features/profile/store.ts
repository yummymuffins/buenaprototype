import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Consideration, Goal, TimeOfDay, Weekday } from '../../types';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';
import { AUTH_ENABLED } from '../../lib/config';
import { DEFAULT_TZ } from '../../lib/time';
import { ensureUpcomingSessions } from '../sessions/store';

// The saved profile draft. Maps 1:1 to the `profiles` table columns so the
// Supabase upsert below is a drop-in once the backend is configured.
export type ProfileDraft = {
  name: string;
  goal: Goal;
  workout_days: Weekday[];
  preferred_time: TimeOfDay;
  considerations: Consideration[];
  timezone: string;
};

const KEY = 'profile';

// Assume US Pacific for now — the intake will capture the real timezone later.
function defaultTimezone(): string {
  return DEFAULT_TZ;
}

export function newDraft(partial: Partial<ProfileDraft>): ProfileDraft {
  return {
    name: '',
    goal: 'feel_energetic',
    workout_days: [],
    preferred_time: 'morning',
    considerations: ['none'],
    timezone: defaultTimezone(),
    ...partial,
  };
}

// A stand-in profile so the app has realistic data to work with while auth is
// off. Returned by loadProfile() when nothing's been saved yet.
export const DUMMY_PROFILE: ProfileDraft = newDraft({
  name: 'John',
  goal: 'feel_energetic',
  workout_days: ['tue', 'thu'],
  preferred_time: 'evening',
  considerations: ['none'],
});

// Persist the profile. Always writes locally; also upserts to Supabase — but
// only once auth is on AND the backend is configured. While AUTH_ENABLED is
// off (now), it's local-only and never touches the database.
export async function saveProfile(draft: ProfileDraft): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(draft));

  // Refresh the scheduled-session window whenever days/time change (intake
  // completion and Profile edits both flow through here).
  await ensureUpcomingSessions(draft);

  if (AUTH_ENABLED && isSupabaseConfigured) {
    const { data } = await supabase.auth.getUser();
    const userId = data.user?.id;
    if (userId) {
      // TODO(backend): columns must match 0001_init.sql (workout_days text[]).
      await supabase.from('profiles').upsert({ id: userId, ...draft });
    }
  }
}

export async function loadProfile(): Promise<ProfileDraft | null> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) {
    // No saved profile yet: show dummy data while auth is off, null otherwise.
    return AUTH_ENABLED ? null : DUMMY_PROFILE;
  }
  try {
    return JSON.parse(raw) as ProfileDraft;
  } catch {
    return null;
  }
}
