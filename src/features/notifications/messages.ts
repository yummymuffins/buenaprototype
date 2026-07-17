// Warm notification copy for an older-adult audience. Mirrors the tone of the
// server-side outreach in supabase/functions/daily-outreach/index.ts.

export function workoutReminder(name: string): { title: string; body: string } {
  return {
    title: 'Time to move 💪',
    body: `${name}, your session is ready whenever you are. Shall we?`,
  };
}

export function missedCheckIn(name: string): { title: string; body: string } {
  return {
    title: 'Checking in',
    body: `Hey ${name}, we missed each other yesterday. Want to try today?`,
  };
}

export function proteinReminder(name: string): { title: string; body: string } {
  return {
    title: 'Recovery time 🥤',
    body: `Nice work, ${name}! A little protein now — a shake or a snack with ~20g — kicks off recovery.`,
  };
}
