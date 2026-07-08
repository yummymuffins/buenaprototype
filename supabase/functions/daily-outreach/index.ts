// daily-outreach: the accountability loop. Invoked once a day by pg_cron.
// For each user it: (1) marks yesterday's missed session, (2) checks the user's
// local 8am–8pm window, (3) advances the outreach state machine, sending a warm
// check-in via Expo push AND inserting a coach message so it shows in-chat even
// if notifications were declined.
//
// State machine:
//   none  -> first   : missed yesterday, not yet messaged today
//   first -> second  : previous check-in ignored ~24h, reference their goal
//   second-> backoff : still ignored, back off ~4 days
//   backoff-> first  : after backoff window, re-engage
// Any user response (a completed session or a user chat message after the last
// outreach) resets the stage to `none`.
import { createClient } from 'npm:@supabase/supabase-js';
import { corsHeaders, json } from '../_shared/cors.ts';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const BACKOFF_DAYS = 4;

const GOAL_PHRASES: Record<string, string> = {
  stay_strong_for_grandkids: 'stay strong for your grandkids',
  improve_balance: 'improve your balance',
  maintain_independence: 'keep your independence',
  feel_energetic: 'feel more energetic',
  manage_condition: 'manage your health',
};

// Local hour + YYYY-MM-DD for a timezone.
function localParts(tz: string): { hour: number; date: string } {
  const now = new Date();
  const fmt = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hour12: false,
  });
  const parts = Object.fromEntries(fmt.formatToParts(now).map((p) => [p.type, p.value]));
  return {
    hour: Number(parts.hour),
    date: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

function addDays(date: string, days: number): string {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function sendPush(token: string, title: string, body: string) {
  try {
    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ to: token, title, body, sound: 'default' }),
    });
  } catch (_e) {
    // Push failures are non-fatal — the message is still saved to the chat.
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const db = createClient(SUPABASE_URL, SERVICE_KEY);
  let messaged = 0;

  const { data: profiles, error } = await db
    .from('profiles')
    .select('id, name, goal, timezone, expo_push_token');
  if (error) return json({ error: String(error) }, 500);

  for (const p of profiles ?? []) {
    const tz = p.timezone || 'America/Los_Angeles';
    const { hour, date: today } = localParts(tz);
    const yesterday = addDays(today, -1);

    // 1. Mark yesterday's scheduled-but-not-completed session as missed.
    await db
      .from('plan_sessions')
      .update({ status: 'missed' })
      .eq('user_id', p.id)
      .eq('scheduled_date', yesterday)
      .eq('status', 'scheduled');

    // Respect the local outreach window.
    if (hour < 8 || hour >= 20) continue;

    // Load outreach state.
    const { data: state } = await db
      .from('outreach_state')
      .select('*')
      .eq('user_id', p.id)
      .maybeSingle();
    const stage = state?.stage ?? 'none';
    const lastOutreach: string | null = state?.last_outreach_date ?? null;
    const backoffUntil: string | null = state?.backoff_until ?? null;

    // Reset if the user responded since the last outreach.
    if (lastOutreach) {
      const { count: responses } = await db
        .from('messages')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', p.id)
        .eq('role', 'user')
        .gt('created_at', lastOutreach);
      if ((responses ?? 0) > 0 && stage !== 'none') {
        await db
          .from('outreach_state')
          .update({ stage: 'none', updated_at: new Date().toISOString() })
          .eq('user_id', p.id);
        continue;
      }
    }

    // Already messaged today? Don't nag twice.
    if (lastOutreach === today) continue;

    // Did they miss yesterday's session?
    const { count: missedCount } = await db
      .from('plan_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', p.id)
      .eq('scheduled_date', yesterday)
      .eq('status', 'missed');
    const missedYesterday = (missedCount ?? 0) > 0;

    let nextStage: string | null = null;
    let body: string | null = null;
    const name = p.name || 'there';

    if (stage === 'none' && missedYesterday) {
      nextStage = 'first';
      body = `Hey ${name}, we missed each other yesterday. Want to try today?`;
    } else if (stage === 'first') {
      nextStage = 'second';
      const goal = GOAL_PHRASES[p.goal] ?? 'feel your best';
      body = `You mentioned wanting to ${goal}. A quick session today would help. Ready?`;
    } else if (stage === 'second') {
      nextStage = 'backoff';
      body = null; // back off silently
    } else if (stage === 'backoff' && backoffUntil && today >= backoffUntil) {
      nextStage = 'first';
      body = `Hi ${name}, it's been a few days. No pressure — want to ease back in with a short session?`;
    }

    if (!nextStage) continue;

    // Persist the outreach message (so it shows in-chat) + push notification.
    if (body) {
      await db.from('messages').insert({
        user_id: p.id,
        role: 'coach',
        kind: 'options',
        body,
        options: [
          { id: 'yes', label: 'Yes, let’s go' },
          { id: 'reschedule', label: 'Reschedule' },
          { id: 'skip', label: 'Skip today' },
        ],
      });
      if (p.expo_push_token) await sendPush(p.expo_push_token, 'Your Coach', body);
      messaged++;
    }

    await db.from('outreach_state').upsert({
      user_id: p.id,
      stage: nextStage,
      last_outreach_date: body ? today : lastOutreach,
      backoff_until: nextStage === 'backoff' ? addDays(today, BACKOFF_DAYS) : null,
      updated_at: new Date().toISOString(),
    });
  }

  return json({ ok: true, messaged });
});
