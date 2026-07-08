// Server-side plan generation (Deno). Canonical copy of the selection logic;
// the client mirror lives at src/features/plan/generate.ts — keep in sync.
import library from './exercise-library.json' with { type: 'json' };

type Consideration = string;
type TargetArea = string;
export type Exercise = {
  id: string;
  name: string;
  description: string;
  targetArea: TargetArea;
  difficulty: string;
  equipment: string;
  contraindications?: Consideration[];
  reps?: string;
  duration?: string;
};

export const EXERCISES = library as Exercise[];

const GOAL_PRIORITY: Record<string, TargetArea[]> = {
  stay_strong_for_grandkids: ['lower_body', 'upper_body', 'full_body'],
  improve_balance: ['balance', 'lower_body', 'mobility'],
  maintain_independence: ['lower_body', 'full_body', 'balance'],
  feel_energetic: ['full_body', 'lower_body', 'upper_body'],
  manage_condition: ['mobility', 'balance', 'full_body'],
};

function isAllowed(ex: Exercise, considerations: Consideration[]): boolean {
  const active = considerations.filter((c) => c !== 'none');
  if (active.length === 0) return true;
  return !(ex.contraindications ?? []).some((c) => active.includes(c));
}

function rotate<T>(arr: T[], seed: number): T[] {
  if (arr.length === 0) return arr;
  const offset = seed % arr.length;
  return [...arr.slice(offset), ...arr.slice(0, offset)];
}

export function generateSessions(input: {
  goal: string;
  considerations: Consideration[];
  sessionsPerWeek: number;
  seed?: number;
}): Exercise[][] {
  const { goal, considerations, sessionsPerWeek } = input;
  const seed = input.seed ?? 0;

  const allowed = EXERCISES.filter((ex) => isAllowed(ex, considerations));
  const priority = GOAL_PRIORITY[goal] ?? [];
  const ranked = [...allowed].sort((a, b) => {
    const ai = priority.indexOf(a.targetArea);
    const bi = priority.indexOf(b.targetArea);
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  const pool = rotate(ranked, seed);
  const perSession = 4;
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
      if (session.length < perSession - 1 && seenAreas.has(ex.targetArea)) continue;
      if (session.find((e) => e.id === ex.id)) continue;
      session.push(ex);
      seenAreas.add(ex.targetArea);
    }
    while (session.length < Math.min(3, pool.length)) {
      const ex = pool[cursor % pool.length];
      cursor++;
      if (!session.find((e) => e.id === ex.id)) session.push(ex);
    }
    sessions.push(session);
  }
  return sessions;
}
