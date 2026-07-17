// Shared domain types. These mirror the Postgres schema in
// supabase/migrations/0001_init.sql. Keep the two in sync.

export type Goal =
  | 'stay_strong_for_grandkids'
  | 'improve_balance'
  | 'maintain_independence'
  | 'feel_energetic'
  | 'manage_condition';

export type ActivityLevel = 'not_active' | 'occasionally_active' | 'regularly_active';

export type TimeOfDay = 'morning' | 'midday' | 'afternoon' | 'evening';

// Weekday keys, Sunday-first to match the S M T W T F S picker order.
export type Weekday = 'sun' | 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat';

export type Consideration =
  | 'none'
  | 'bad_knees'
  | 'bad_back'
  | 'shoulder_issues'
  | 'balance_concerns'
  | 'recovering_from_injury';

export type Profile = {
  id: string; // === auth.users.id
  name: string;
  goal: Goal;
  activity_level?: ActivityLevel; // no longer asked at intake; kept for later use
  workout_days: Weekday[]; // which days of the week to train (frequency = length)
  preferred_time: TimeOfDay;
  considerations: Consideration[];
  timezone: string; // IANA, e.g. "America/Los_Angeles"
  expo_push_token: string | null;
  created_at: string;
};

export type TargetArea =
  | 'lower_body'
  | 'upper_body'
  | 'core'
  | 'balance'
  | 'mobility'
  | 'full_body';

export type Difficulty = 'easy' | 'moderate' | 'challenging';

export type Exercise = {
  id: string;
  name: string;
  description: string;
  targetArea: TargetArea;
  difficulty: Difficulty;
  equipment: 'none' | 'light_dumbbells' | 'chair';
  // Exercises to avoid for a given consideration (used by plan filtering).
  contraindications?: Consideration[];
  reps?: string; // e.g. "10-12 reps"
  duration?: string; // e.g. "30 seconds"
};

export type PlanStatus = 'active' | 'archived';

export type Plan = {
  id: string;
  user_id: string;
  week_start: string; // date
  status: PlanStatus;
  created_at: string;
};

export type SessionStatus = 'scheduled' | 'completed' | 'missed' | 'rescheduled';

export type PlanSession = {
  id: string;
  plan_id: string;
  user_id: string;
  scheduled_date: string; // date
  scheduled_time: TimeOfDay;
  exercises: Exercise[]; // embedded at generation time
  status: SessionStatus;
  completed_at: string | null;
};

// Local-first session record (the on-device source of truth for what was
// scheduled and done). A lighter shape than PlanSession — no plan_id/user_id —
// that maps onto the plan_sessions columns when we move to Supabase.
export type LocalSession = {
  id: string;
  date: string; // 'YYYY-MM-DD' (local to the user's timezone)
  time: TimeOfDay;
  status: SessionStatus;
  exercises?: Exercise[];
  completedAt?: string; // ISO timestamp
};

export type MessageRole = 'coach' | 'user';
export type MessageKind = 'text' | 'options' | 'session';

export type MessageOption = { id: string; label: string };

export type Message = {
  id: string;
  user_id: string;
  role: MessageRole;
  kind: MessageKind;
  body: string;
  options: MessageOption[] | null;
  created_at: string;
};

export type OutreachStage = 'none' | 'first' | 'second' | 'backoff';

export type OutreachState = {
  user_id: string;
  stage: OutreachStage;
  last_outreach_date: string | null;
  backoff_until: string | null;
  updated_at: string;
};
