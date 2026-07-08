// Lightweight UI-side chat model (the DB `Message` type lives in src/types).

export type ChatOption = { id: string; label: string };

export type ChatMessage = {
  id: string;
  role: 'coach' | 'user';
  body: string;
  // Tap options rendered beneath a coach message; consumed when the user taps.
  options?: ChatOption[];
};

let counter = 0;
export function chatMessage(
  role: ChatMessage['role'],
  body: string,
  options?: ChatOption[]
): ChatMessage {
  counter += 1;
  return { id: `${Date.now()}-${counter}`, role, body, options };
}
