// coach-reply: generates the coach's next chat message with Claude Haiku 4.5.
// The client sends recent conversation context; we return a single warm reply.
// Non-streaming so the message lands all at once, like a real text.
import { anthropic, COACH_MODEL } from '../_shared/anthropic.ts';
import { corsHeaders, json } from '../_shared/cors.ts';

type Turn = { role: 'coach' | 'user'; body: string };

const SYSTEM = `You are a warm, encouraging fitness coach for an older adult (roughly 60–75).
You text like a supportive friend, not a clinician. Keep replies short (1–3 sentences),
plain, and free of jargon. Be patient and never pushy. Celebrate small wins. If the person
seems tired or sore, encourage rest. Never give medical advice; suggest they check with a
doctor for anything health-related. Do not invent workout plans here — the app handles that.`;

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  try {
    const { profile, history } = (await req.json()) as {
      profile: { name: string; goal?: string };
      history: Turn[];
    };

    const messages = (history ?? []).map((t) => ({
      role: t.role === 'coach' ? ('assistant' as const) : ('user' as const),
      content: t.body,
    }));
    // The Messages API must start with a user turn.
    if (messages.length === 0 || messages[0].role !== 'user') {
      messages.unshift({ role: 'user', content: 'Hi' });
    }

    const client = anthropic();
    const response = await client.messages.create({
      model: COACH_MODEL,
      max_tokens: 300,
      system:
        SYSTEM +
        (profile?.name ? `\n\nThe person's name is ${profile.name}.` : '') +
        (profile?.goal ? `\nTheir goal: ${profile.goal}.` : ''),
      messages,
    });

    const body = response.content
      .filter((b) => b.type === 'text')
      .map((b) => (b as { text: string }).text)
      .join('')
      .trim();

    return json({ body });
  } catch (err) {
    return json({ error: String(err) }, 500);
  }
});
