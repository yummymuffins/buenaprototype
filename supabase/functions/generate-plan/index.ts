// generate-plan: build a personalized weekly plan from the exercise library,
// filtered by the user's goal + physical considerations, and persist it.
// Exercises are embedded into each plan_session so the app renders from the DB.
import { createClient } from 'npm:@supabase/supabase-js';
import { generateSessions } from '../_shared/plan.ts';
import { corsHeaders, json } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const ANON_KEY = Deno.env.get('SUPABASE_ANON_KEY')!;

// Next upcoming date (YYYY-MM-DD) for each chosen weekday, in week order.
const WEEKDAY_INDEX: Record<string, number> = {
  sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6,
};

function nextDatesForDays(days: string[]): string[] {
  const today = new Date();
  const todayIdx = today.getDay();
  const ordered = [...days].sort(
    (a, b) => (WEEKDAY_INDEX[a] ?? 0) - (WEEKDAY_INDEX[b] ?? 0)
  );
  return ordered.map((day) => {
    const target = WEEKDAY_INDEX[day] ?? 0;
    let delta = (target - todayIdx + 7) % 7;
    if (delta === 0) delta = 7; // schedule the next occurrence, not today
    const d = new Date(today);
    d.setDate(d.getDate() + delta);
    return d.toISOString().slice(0, 10);
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    // Identify the caller from their JWT (passed by supabase.functions.invoke).
    const authHeader = req.headers.get('Authorization') ?? '';
    const authed = createClient(SUPABASE_URL, ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await authed.auth.getUser();
    if (userErr || !userData.user) return json({ error: 'unauthorized' }, 401);
    const userId = userData.user.id;

    // Service client for privileged writes.
    const db = createClient(SUPABASE_URL, SERVICE_KEY);
    const { data: profile, error: pErr } = await db
      .from('profiles')
      .select('goal, considerations, workout_days, preferred_time')
      .eq('id', userId)
      .single();
    if (pErr || !profile) return json({ error: 'profile not found' }, 404);

    const days: string[] =
      (profile.workout_days ?? []).length > 0
        ? profile.workout_days
        : ['mon', 'wed', 'fri'];
    const sessions = generateSessions({
      goal: profile.goal ?? 'feel_energetic',
      considerations: profile.considerations ?? [],
      sessionsPerWeek: days.length,
      seed: new Date().getUTCDate(), // weekly variety
    });

    const weekStart = new Date().toISOString().slice(0, 10);
    const { data: plan, error: planErr } = await db
      .from('plans')
      .insert({ user_id: userId, week_start: weekStart, status: 'active' })
      .select()
      .single();
    if (planErr || !plan) return json({ error: 'could not create plan' }, 500);

    const dates = nextDatesForDays(days);
    const rows = sessions.map((exercises, i) => ({
      plan_id: plan.id,
      user_id: userId,
      scheduled_date: dates[i],
      scheduled_time: profile.preferred_time ?? 'morning',
      exercises,
      status: 'scheduled',
    }));
    const { data: inserted, error: sErr } = await db
      .from('plan_sessions')
      .insert(rows)
      .select();
    if (sErr) return json({ error: 'could not create sessions' }, 500);

    return json({ planId: plan.id, firstSession: inserted?.[0] ?? null });
  } catch (err) {
    return json({ error: String(err) }, 500);
  }
});
