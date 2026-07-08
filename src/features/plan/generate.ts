import type { Consideration, Exercise, Goal, TargetArea } from '../../types';

// Pure plan-generation logic. Filters the library by physical considerations,
// biases exercise selection toward the user's goal, and builds a balanced set
// of sessions. This mirrors the server-side logic in
// supabase/functions/generate-plan — keep the two in sync.
//
// NOTE: the canonical plan generation runs server-side in the Edge Function
// (per the security model). This client copy powers local dev/preview when the
// backend isn't configured yet.

const GOAL_PRIORITY: Record<Goal, TargetArea[]> = {
  stay_strong_for_grandkids: ['lower_body', 'upper_body', 'full_body'],
  improve_balance: ['balance', 'lower_body', 'mobility'],
  maintain_independence: ['lower_body', 'full_body', 'balance'],
  feel_energetic: ['full_body', 'lower_body', 'upper_body'],
  manage_condition: ['mobility', 'balance', 'full_body'],
};

function isAllowed(ex: Exercise, considerations: Consideration[]): boolean {
  const active: Consideration[] = considerations.filter((c) => c !== 'none');
  if (active.length === 0) return true;
  return !(ex.contraindications ?? []).some((c) => active.includes(c));
}

// Deterministic-ish shuffle so weekly regeneration adds variety via `seed`.
function rotate<T>(arr: T[], seed: number): T[] {
  if (arr.length === 0) return arr;
  const offset = seed % arr.length;
  return [...arr.slice(offset), ...arr.slice(0, offset)];
}

export function generateSessions(input: {
  goal: Goal;
  considerations: Consideration[];
  sessionsPerWeek: number;
  library: Exercise[];
  seed?: number;
}): Exercise[][] {
  const { goal, considerations, sessionsPerWeek, library } = input;
  const seed = input.seed ?? 0;

  const allowed = library.filter((ex) => isAllowed(ex, considerations));
  const priority = GOAL_PRIORITY[goal];

  // Order allowed exercises: goal-priority target areas first, then the rest.
  const ranked = [...allowed].sort((a, b) => {
    const ai = priority.indexOf(a.targetArea);
    const bi = priority.indexOf(b.targetArea);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  const pool = rotate(ranked, seed);
  const perSession = 4; // 3–4 exercises; use 4 when enough are available
  const sessions: Exercise[][] = [];

  let cursor = 0;
  for (let s = 0; s < sessionsPerWeek; s++) {
    const session: Exercise[] = [];
    const seenAreas = new Set<TargetArea>();
    let guard = 0;
    while (session.length < perSession && guard < pool.length * 2) {
      const ex = pool[cursor % pool.length];
      cursor++;
      guard++;
      // Prefer a balanced mix of target areas within a session.
      if (session.length < perSession - 1 && seenAreas.has(ex.targetArea)) continue;
      if (session.find((e) => e.id === ex.id)) continue;
      session.push(ex);
      seenAreas.add(ex.targetArea);
    }
    // Fallback fill if the balance constraint left us short.
    while (session.length < Math.min(3, pool.length)) {
      const ex = pool[cursor % pool.length];
      cursor++;
      if (!session.find((e) => e.id === ex.id)) session.push(ex);
    }
    sessions.push(session);
  }

  return sessions;
}
