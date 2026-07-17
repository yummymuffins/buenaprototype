import { useRef, useState } from 'react';
import {
  chatMessage,
  videoMessage,
  type ChatMessage,
} from '../../chat/types';

// Anna coaching demo. Assumes a profile already exists (John — works out Tue/Thu
// evenings), so it skips intake entirely (that flow lives in useCoachFlow.ts).
// It's Thursday evening: Anna sends a hype video, waits for John to reach the
// gym, then motivates him through the session. Free-text chat, keyword-driven.

const NAME = 'John';
const MOTIVATION_VIDEO = '/Motivation_Thu.mp4';
const PUSHUP_VIDEO = '/Pushup_Anna.mp4';

type Exercise = { name: string; amount: string; isPushup?: boolean };

// John's Thursday-evening session.
const WORKOUT: Exercise[] = [
  { name: 'Warm-up: Standing March', amount: '60 seconds' },
  { name: 'Wall Push-Ups', amount: '10 reps', isPushup: true },
  { name: 'Chair Stands', amount: '10 reps' },
  { name: 'Standing Calf Raises', amount: '12 reps' },
];

type Phase = 'ready' | 'working' | 'done';
type State = { phase: Phase; idx: number };

function openingMessages(): ChatMessage[] {
  return [
    chatMessage('coach', `Evening, ${NAME}! 🌆 It's Thursday — session time. Little fuel before you head out 👇`),
    videoMessage('coach', MOTIVATION_VIDEO, 'Your Thursday hype 🔥'),
    chatMessage('coach', 'Let me know when you are in the gym 💪'),
  ];
}

function presentExercise(i: number): string {
  const ex = WORKOUT[i];
  const lead = i === 0 ? `Let's GO, ${NAME}! 🙌 Four quick moves tonight. First up:` : '🔥 Nice work! Next:';
  let msg = `${lead}\n\n${i + 1}/${WORKOUT.length} · ${ex.name} — ${ex.amount}\n\nSay “done” when you finish.`;
  if (ex.isPushup) msg += ` Not sure on form? Just ask me “how do I do a push-up?”`;
  return msg;
}

// Pure responder: given the current state + user's text, return Anna's reply
// message(s) and the next state.
function annaReply(text: string, state: State): { replies: ChatMessage[]; next: State } {
  const t = text.toLowerCase();
  const say = (s: string) => chatMessage('coach', s);

  // Anytime: "how do I do a push-up?" → send the form video.
  if (/(push.?up|push up)/.test(t) && /(how|form|do|show|demo)/.test(t)) {
    return {
      replies: [
        videoMessage('coach', PUSHUP_VIDEO, 'Push-up form 👇'),
        say(`Here you go, ${NAME} — hands under your shoulders, body in one straight line, lower with control and press back up. Give it a shot!`),
      ],
      next: state,
    };
  }

  if (state.phase === 'ready') {
    if (/\b(here|gym|ready|arrived|made it|let'?s go|lets go|i'?m in|im in|in position|start|begin)\b/.test(t)) {
      return { replies: [say(presentExercise(0))], next: { phase: 'working', idx: 0 } };
    }
    return {
      replies: [say(`You've got this, ${NAME}. 💪 Get yourself to the gym and text me the moment you're there — I'll walk you through it.`)],
      next: state,
    };
  }

  if (state.phase === 'working') {
    const ex = WORKOUT[state.idx];
    if (/\b(done|finished|complete|completed|next|got it|yep|yes|✓|✅)\b/.test(t)) {
      const nextIdx = state.idx + 1;
      if (nextIdx < WORKOUT.length) {
        return { replies: [say(presentExercise(nextIdx))], next: { phase: 'working', idx: nextIdx } };
      }
      return {
        replies: [say(`That's the whole session, ${NAME}! 🎉 You showed up AND finished — that's what counts. Rest up, hydrate, and I'll see you Tuesday evening. So proud of you. 🙌`)],
        next: { phase: 'done', idx: state.idx },
      };
    }
    if (/\b(tired|can'?t|cant|hard|tough|quit|give up|break|stop)\b/.test(t)) {
      return {
        replies: [say(`I hear you — that burn means it's working. 🔥 One more push: give me those ${ex.name.toLowerCase()}. I'm right here with you. Say “done” when it's finished.`)],
        next: state,
      };
    }
    return {
      replies: [say(`Keep going, ${NAME}! You're on ${ex.name} (${ex.amount}). Say “done” when you're through and we'll move on. 💪`)],
      next: state,
    };
  }

  // done
  return {
    replies: [say(`Session's in the books, ${NAME}. 🙌 Recover well — text me Tuesday and we'll do it again.`)],
    next: state,
  };
}

export function useAnnaChat() {
  const [messages, setMessages] = useState<ChatMessage[]>(openingMessages);
  const stateRef = useRef<State>({ phase: 'ready', idx: 0 });
  const [typing, setTyping] = useState(false);

  function onSubmitText(text: string) {
    const trimmed = text.trim();
    if (!trimmed || typing) return;
    setMessages((prev) => [...prev, chatMessage('user', trimmed)]);
    setTyping(true);
    setTimeout(() => {
      const { replies, next } = annaReply(trimmed, stateRef.current);
      stateRef.current = next;
      setMessages((prev) => [...prev, ...replies]);
      setTyping(false);
    }, 550);
  }

  return { messages, typing, onSubmitText };
}
