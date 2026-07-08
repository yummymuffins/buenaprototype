import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Consideration, Goal, TimeOfDay, Weekday } from '../../types';
import { isSupabaseConfigured, supabase } from '../../lib/supabase';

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

function deviceTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Los_Angeles';
  } catch {
    return 'America/Los_Angeles';
  }
}

export function newDraft(partial: Partial<ProfileDraft>): ProfileDraft {
  return {
    name: '',
    goal: 'feel_energetic',
    workout_days: [],
    preferred_time: 'morning',
    considerations: ['none'],
    timezone: deviceTimezone(),
    ...partial,
  };
}

// Persist the profile. Always writes locally; also upserts to Supabase when the
// backend is configured and a user is signed in. Today (backend off) it's just
// AsyncStorage — the Supabase branch is the seam for later.
export async function saveProfile(draft: ProfileDraft): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(draft));

  if (isSupabaseConfigured) {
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
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ProfileDraft;
  } catch {
    return null;
  }
}
