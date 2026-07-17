import { useMemo, useState } from 'react';
import type { Consideration, Exercise, Goal, TimeOfDay, Weekday } from '../../types';
import { EXERCISES } from '../../data/exercises';
import { generateSessions } from '../plan/generate';
import {
  GOAL_LABELS,
  INTAKE_STEPS,
  WEEKDAYS,
  WEEKDAY_SHORT,
  type IntakeStep,
} from '../intake/intake-config';
import { newDraft, saveProfile } from '../profile/store';
import { completeSession } from '../sessions/store';
import { getTimezone, nowInTz } from '../../lib/time';
import {
  chatMessage,
  videoMessage,
  type ChatMessage,
  type ChatOption,
} from '../../chat/types';

// Anna's hype video (served from the project's public/ folder on web).
const HYPE_VIDEO = '/Video%202.mp4';

// Demo startup: it's Thursday evening and Anna proactively hypes the user with
// a video before easing into intake.
function openingMessages(): ChatMessage[] {
  return [
    chatMessage(
      'coach',
      "Happy Thursday evening! 🌆 One day from the weekend — let's finish the week strong. I made you something 👇"
    ),
    videoMessage('coach', HYPE_VIDEO, 'Your Thursday hype 💪'),
    chatMessage(
      'coach',
      "Okay, THAT'S the energy. 🔥 Before we dive in — what should I call you?"
    ),
  ];
}

// Orchestrates the whole coach conversation: intake → save profile → plan →
// first session. For local dev/preview this runs on-device (plan from the
// bundled library); saveProfile writes to AsyncStorage now and upserts to
// Supabase once the backend is configured (see src/features/profile/store.ts).

type Stage =
  | { name: 'intake'; index: number; draft: string[] }
  | { name: 'generating' }
  | { name: 'offer' }
  | { name: 'session'; sIdx: number; eIdx: number }
  | { name: 'done' };

type Answers = {
  name: string;
  goal: Goal;
  workout_days: Weekday[];
  preferred_time: TimeOfDay;
  considerations: Consideration[];
};

export type InputMode = 'text' | 'options' | 'days' | 'none';

const TIME_LABELS: Record<TimeOfDay, string> = {
  morning: 'in the morning',
  midday: 'around midday',
  afternoon: 'in the afternoon',
  evening: 'in the evening',
};

// "Mon, Wed, Fri" in week order.
function formatDays(days: Weekday[]): string {
  return WEEKDAYS.filter((d) => days.includes(d.key))
    .map((d) => WEEKDAY_SHORT[d.key])
    .join(', ');
}

function optionsFor(step: IntakeStep, draft: string[]): ChatOption[] {
  if (step.input === 'multi') {
    const opts: ChatOption[] = (step.options ?? []).map((o) => ({
      id: o.id,
      label: (draft.includes(o.value) ? '✓ ' : '') + o.label,
    }));
    opts.push({ id: '__done__', label: 'Done' });
    return opts;
  }
  return (step.options ?? []).map((o) => ({ id: o.id, label: o.label }));
}

export function useCoachFlow() {
  const [messages, setMessages] = useState<ChatMessage[]>(openingMessages);
  const [stage, setStage] = useState<Stage>({ name: 'intake', index: 0, draft: [] });
  const [answers, setAnswers] = useState<Partial<Answers>>({});
  const [sessions, setSessions] = useState<Exercise[][]>([]);

  const currentStep =
    stage.name === 'intake' ? INTAKE_STEPS[stage.index] : undefined;

  const inputMode: InputMode = useMemo(() => {
    if (stage.name === 'intake') {
      if (currentStep?.input === 'text') return 'text';
      if (currentStep?.input === 'days') return 'days';
      return 'options';
    }
    if (stage.name === 'offer' || stage.name === 'session') return 'options';
    return 'none';
  }, [stage, currentStep]);

  const textPlaceholder = currentStep?.input === 'text' ? 'Type your name…' : '';

  function pushCoach(body: string, options?: ChatOption[]) {
    setMessages((prev) => [...prev, chatMessage('coach', body, options)]);
  }
  function pushUser(body: string) {
    setMessages((prev) => [...prev, chatMessage('user', body)]);
  }
  function setLastOptions(options: ChatOption[]) {
    setMessages((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i >= 0; i--) {
        if (copy[i].role === 'coach') {
          copy[i] = { ...copy[i], options };
          break;
        }
      }
      return copy;
    });
  }

  // Present intake step `index`. Tap-option steps attach options to the prompt;
  // text and days steps render their own input control (Composer / WeekdayPicker).
  function presentIntake(index: number, draft: string[]) {
    const step = INTAKE_STEPS[index];
    const opts =
      step.input === 'text' || step.input === 'days'
        ? undefined
        : optionsFor(step, draft);
    pushCoach(step.prompt, opts);
    setStage({ name: 'intake', index, draft });
  }

  function finishIntake(finalAnswers: Answers) {
    setAnswers(finalAnswers);
    setStage({ name: 'generating' });
    pushCoach('Give me just a moment to put together your plan…');

    // Persist the profile (AsyncStorage now; Supabase upsert when configured).
    void saveProfile(
      newDraft({
        name: finalAnswers.name,
        goal: finalAnswers.goal,
        workout_days: finalAnswers.workout_days,
        preferred_time: finalAnswers.preferred_time,
        considerations: finalAnswers.considerations,
      })
    );

    const sessions = generateSessions({
      goal: finalAnswers.goal,
      considerations: finalAnswers.considerations,
      sessionsPerWeek: finalAnswers.workout_days.length || 3,
      library: EXERCISES,
    });
    setSessions(sessions);

    const goalLabel = GOAL_LABELS[finalAnswers.goal];
    const days = formatDays(finalAnswers.workout_days);
    setTimeout(() => {
      pushCoach(
        `All set, ${finalAnswers.name}! I've built you a plan for ${days} to help you ${goalLabel}. ` +
          `Each session is a few gentle exercises. Want to try your first one right now?`,
        [
          { id: 'start', label: 'Yes, let’s go' },
          { id: 'later', label: 'Maybe later' },
        ]
      );
      setStage({ name: 'offer' });
    }, 700);
  }

  function presentExercise(sIdx: number, eIdx: number) {
    const session = sessions[sIdx];
    const ex = session[eIdx];
    const amount = ex.reps ?? ex.duration ?? '';
    pushCoach(
      `Exercise ${eIdx + 1} of ${session.length}: ${ex.name}\n${amount}\n\n${ex.description}`,
      [{ id: 'done', label: 'I did it ✓' }]
    );
    setStage({ name: 'session', sIdx, eIdx });
  }

  // --- Public handlers ---

  function onSubmitText(text: string) {
    if (stage.name !== 'intake' || currentStep?.input !== 'text') return;
    pushUser(text);
    if (currentStep.key === 'name') setAnswers((a) => ({ ...a, name: text }));
    presentIntake(stage.index + 1, []);
  }

  function onSubmitDays(days: Weekday[]) {
    if (stage.name !== 'intake' || currentStep?.input !== 'days') return;
    pushUser(formatDays(days));
    setAnswers((a) => ({ ...a, workout_days: days }));
    presentIntake(stage.index + 1, []);
  }

  function onSelectOption(option: ChatOption) {
    if (stage.name === 'intake' && currentStep) {
      const step = currentStep;

      if (step.input === 'multi') {
        if (option.id === '__done__') {
          const draft = stage.draft.length ? stage.draft : ['none'];
          const considerations = draft as Consideration[];
          pushUser(
            considerations
              .map((v) => step.options?.find((o) => o.value === v)?.label ?? v)
              .join(', ')
          );
          finishIntake({ ...(answers as Answers), considerations });
          return;
        }
        const base = step.options?.find((o) => o.id === option.id);
        if (!base) return;
        let draft = [...stage.draft];
        if (base.value === 'none') {
          draft = draft.includes('none') ? [] : ['none'];
        } else {
          draft = draft.filter((v) => v !== 'none');
          draft = draft.includes(base.value)
            ? draft.filter((v) => v !== base.value)
            : [...draft, base.value];
        }
        setStage({ ...stage, draft });
        setLastOptions(optionsFor(step, draft));
        return;
      }

      // single-select (goal, preferred_time)
      const base = step.options?.find((o) => o.id === option.id);
      if (!base) return;
      pushUser(base.label);
      setAnswers((a) => ({ ...a, [step.key]: base.value }));
      presentIntake(stage.index + 1, []);
      return;
    }

    if (stage.name === 'offer') {
      if (option.id === 'start') {
        pushUser('Yes, let’s go');
        presentExercise(0, 0);
      } else {
        pushUser('Maybe later');
        pushCoach(
          `No problem at all. I'll check in with you ${
            TIME_LABELS[(answers.preferred_time as TimeOfDay) ?? 'morning']
          } on your next scheduled day. You've got this. 💪`
        );
        setStage({ name: 'done' });
      }
      return;
    }

    if (stage.name === 'session') {
      pushUser('I did it ✓');
      const session = sessions[stage.sIdx];
      const nextE = stage.eIdx + 1;
      if (nextE < session.length) {
        setTimeout(() => presentExercise(stage.sIdx, nextE), 250);
      } else {
        // Record the completion in the session log (the source of truth that
        // drives accountability + notifications).
        const today = nowInTz(getTimezone()).dateISO;
        void completeSession(today, session);
        setTimeout(() => {
          pushCoach(
            `Beautiful work — that's your whole session done! 🎉 I'm proud of you. ` +
              `I'll see you ${TIME_LABELS[(answers.preferred_time as TimeOfDay) ?? 'morning']} for the next one.`
          );
          setStage({ name: 'done' });
        }, 300);
      }
    }
  }

  return {
    messages,
    inputMode,
    textPlaceholder,
    onSelectOption,
    onSubmitText,
    onSubmitDays,
  };
}
