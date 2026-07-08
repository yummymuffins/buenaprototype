import type { Consideration, Goal, TimeOfDay, Weekday } from '../../types';

// The tap-to-answer intake flow (5 questions). `name` is the one typed field;
// `days` is a weekday picker; the rest are tap options. The option arrays are
// exported so the Profile editor reuses them — one source of truth.

export type IntakeKey =
  | 'name'
  | 'goal'
  | 'days'
  | 'preferred_time'
  | 'considerations';

export type IntakeOption = { id: string; label: string; value: string };

export type IntakeStep = {
  key: IntakeKey;
  prompt: string;
  input: 'text' | 'single' | 'multi' | 'days';
  options?: IntakeOption[];
};

// Sunday-first to match the S M T W T F S picker.
export const WEEKDAYS: { key: Weekday; label: string }[] = [
  { key: 'sun', label: 'S' },
  { key: 'mon', label: 'M' },
  { key: 'tue', label: 'T' },
  { key: 'wed', label: 'W' },
  { key: 'thu', label: 'T' },
  { key: 'fri', label: 'F' },
  { key: 'sat', label: 'S' },
];

export const GOAL_OPTIONS: IntakeOption[] = [
  { id: 'g1', label: 'Stay strong for my grandkids', value: 'stay_strong_for_grandkids' },
  { id: 'g2', label: 'Improve balance & prevent falls', value: 'improve_balance' },
  { id: 'g3', label: 'Maintain my independence', value: 'maintain_independence' },
  { id: 'g4', label: 'Feel more energetic', value: 'feel_energetic' },
  { id: 'g5', label: 'Manage a health condition', value: 'manage_condition' },
];

export const TIME_OPTIONS: IntakeOption[] = [
  { id: 't1', label: 'Morning', value: 'morning' },
  { id: 't2', label: 'Midday', value: 'midday' },
  { id: 't3', label: 'Afternoon', value: 'afternoon' },
  { id: 't4', label: 'Evening', value: 'evening' },
];

export const CONSIDERATION_OPTIONS: IntakeOption[] = [
  { id: 'c0', label: 'No issues', value: 'none' },
  { id: 'c1', label: 'Bad knees', value: 'bad_knees' },
  { id: 'c2', label: 'Bad back', value: 'bad_back' },
  { id: 'c3', label: 'Shoulder issues', value: 'shoulder_issues' },
  { id: 'c4', label: 'Balance concerns', value: 'balance_concerns' },
  { id: 'c5', label: 'Recovering from injury', value: 'recovering_from_injury' },
];

export const INTAKE_STEPS: IntakeStep[] = [
  {
    key: 'name',
    prompt:
      "Hi there! I'm your coach. I'll help you build a routine and keep you on track. First — what should I call you?",
    input: 'text',
  },
  {
    key: 'goal',
    prompt: 'Wonderful. What matters most to you right now?',
    input: 'single',
    options: GOAL_OPTIONS,
  },
  {
    key: 'days',
    prompt: 'Which days would you like to work out? Tap the days, then tap Done.',
    input: 'days',
  },
  {
    key: 'preferred_time',
    prompt: 'And what time of day works best?',
    input: 'single',
    options: TIME_OPTIONS,
  },
  {
    key: 'considerations',
    prompt:
      'Last one. Anything I should keep in mind? Tap all that apply, then tap Done.',
    input: 'multi',
    options: CONSIDERATION_OPTIONS,
  },
];

// Shape produced by a completed intake.
export type IntakeAnswers = {
  name: string;
  goal: Goal;
  workout_days: Weekday[];
  preferred_time: TimeOfDay;
  considerations: Consideration[];
};

export const GOAL_LABELS: Record<Goal, string> = {
  stay_strong_for_grandkids: 'stay strong for your grandkids',
  improve_balance: 'improve your balance and prevent falls',
  maintain_independence: 'maintain your independence',
  feel_energetic: 'feel more energetic',
  manage_condition: 'manage your health condition',
};

// Full-word labels for weekdays, for confirmations like "Mon, Wed, Fri".
export const WEEKDAY_SHORT: Record<Weekday, string> = {
  sun: 'Sun',
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
};
