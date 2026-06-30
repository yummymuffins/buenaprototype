// trainer.ts
// Data model + scripted content for the chest-day demo.
// Two trainers (Sarah / Brad) share one fixed workout; lines are parameterized
// by the active trainer's name. No network/API — everything runs locally.

export type Role = 'trainer' | 'user';

export type MessageKind = 'text' | 'video';

export type Message = {
  id: string;
  role: Role;
  text: string;
  kind?: MessageKind; // 'video' renders a video-card bubble
};

export type TrainerId = 'sarah' | 'brad';

export type Trainer = {
  id: TrainerId;
  name: string;
  initial: string;
  color: string; // avatar circle background
};

export const TRAINERS: Record<TrainerId, Trainer> = {
  sarah: { id: 'sarah', name: 'Sarah', initial: 'S', color: '#d6336c' },
  brad: { id: 'brad', name: 'Brad', initial: 'B', color: '#1c7ed6' },
};

// Drives the per-set flow in WorkoutScreen.
export type Phase = 'awaitVideo' | 'analyzing' | 'awaitCheck' | 'done';

let idCounter = 0;
export function makeMessage(
  role: Role,
  text: string,
  kind: MessageKind = 'text'
): Message {
  idCounter += 1;
  return { id: `${Date.now()}-${idCounter}`, role, text, kind };
}

// ---- Chest-day exercise list ----

export type Exercise = {
  id: string;
  name: string;
  prescription: string; // e.g. "135 lbs · 3 sets × 8 reps"
  sets: number;
};

export const CHEST_DAY: Exercise[] = [
  { id: 'pushup-warmup', name: 'Warm-up Push-ups', prescription: 'Bodyweight · 1 set × 10 reps', sets: 1 },
  { id: 'bench', name: 'Barbell Bench Press', prescription: '135 lbs · 3 sets × 8 reps', sets: 3 },
  { id: 'incline-db', name: 'Incline Dumbbell Press', prescription: '50 lbs · 3 sets × 10 reps', sets: 3 },
  { id: 'cable-fly', name: 'Cable Chest Fly', prescription: '30 lbs · 3 sets × 12 reps', sets: 3 },
  { id: 'dips', name: 'Chest Dips', prescription: 'Bodyweight · 3 sets × 10 reps', sets: 3 },
  { id: 'pushup-burnout', name: 'Push-up Burnout', prescription: 'Bodyweight · 2 sets × to failure', sets: 2 },
];

// ---- Dynamic analysis: a pool of varied, form-specific lines per exercise ----

const ANALYSIS_POOL: Record<string, string[]> = {
  'pushup-warmup': [
    'Solid warm-up! Chest came within ~2 inches of the floor and your hips stayed level. Elbows tucked ~45° — easy on the shoulders.',
    'Nice reps. I noticed a slight sag in the lower back near rep 8 — brace your core a touch harder. Tempo was clean.',
    'Good depth and a full lockout every rep. Try slowing the way down by a half-count to wake the chest up more.',
  ],
  bench: [
    'Strong bar path — straight line from mid-chest to lockout. Wrists stacked over elbows. Keep that leg drive going.',
    'Good touch point on the chest, but the bar drifted toward your neck on rep 6. Aim for the nipple line and keep elbows ~75°.',
    'Controlled descent and a confident press. Your right arm locked out slightly ahead of the left — press them evenly.',
  ],
  'incline-db': [
    'Great stretch at the bottom and the dumbbells tracked together at the top. Shoulder blades stayed pinned — perfect.',
    'Nice press, but you flared the elbows wide at the bottom. Tuck them in a bit to protect the shoulders and load the chest.',
    'Good control. The dumbbells clanked together at lockout — stop just short to keep tension on the upper chest.',
  ],
  'cable-fly': [
    'Beautiful arc — soft elbows held constant the whole rep. Big squeeze at the midline. Textbook fly.',
    'Good stretch, but you bent the elbows into a press near the end. Keep the slight bend fixed and think "hug a tree."',
    'Nice tempo. Step forward an inch so the cables stay under tension at the top of the squeeze.',
  ],
  dips: [
    'Great depth — shoulders dropped just below the elbows. Nice forward lean to bias the chest. Controlled all the way.',
    'Solid reps. You shrugged up near the top a couple times — keep the shoulders down and back throughout.',
    'Good lean and tempo. Go an inch deeper if your shoulders feel healthy to get more chest stretch.',
  ],
  'pushup-burnout': [
    'Awesome burnout — full range right up to failure with no form breakdown. That\'s how you finish chest day.',
    'Great effort! Form held until the last 2 reps where the hips dipped — totally normal at failure. Strong finish.',
    'Nice grind. You paused at the top to recover instead of resting at the bottom — smart way to squeeze out extra reps.',
  ],
};

export function pickAnalysis(exerciseId: string): string {
  const pool = ANALYSIS_POOL[exerciseId] ?? ['Nice work on that set!'];
  return pool[Math.floor(Math.random() * pool.length)];
}

// ---- Scripted lines (parameterized by the active trainer's name) ----

export function sessionIntro(name: string): string {
  return (
    `Welcome to chest day! 💪 I'm ${name}, let's get to work.\n\n` +
    `We've got ${CHEST_DAY.length} exercises today. For the first set of each, ` +
    `upload a quick video and I'll check your form. After that, just tap the check ` +
    `when each set is done. Tap "✕ End" anytime if you need to stop.`
  );
}

export function exerciseIntro(ex: Exercise, index: number, name: string): string {
  const order = `Exercise ${index + 1}/${CHEST_DAY.length}`;
  return (
    `${order} — ${ex.name}\n🏋️ ${ex.prescription}\n\n` +
    `Knock out your first set, then upload the video so I can check your form.`
  );
}

export function setCue(setNumber: number): string {
  const cues = [
    `Set ${setNumber} — when you're ready. 🔒`,
    `Onto set ${setNumber}. Same tempo, control it.`,
    `Set ${setNumber}. Tap the check when it's racked.`,
  ];
  return cues[(setNumber - 1) % cues.length];
}

export function endedEarlyLine(name: string): string {
  return (
    `No problem — we'll call it here. 👊\n\n` +
    `Every rep counts. Recover well and I'll see you next session. — ${name}`
  );
}

export const WORKOUT_DONE_LINE =
  "That's a wrap on chest day! 🔥 All 6 exercises done — great session. Hydrate and get some protein in.";
