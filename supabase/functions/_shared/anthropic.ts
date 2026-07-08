// Anthropic client for Edge Functions. The API key lives ONLY here, as a
// Supabase Edge Function secret (ANTHROPIC_API_KEY) — never in the client app.
//
// Model: Claude Haiku 4.5 for the MVP (fast + cheap). Swap to `claude-sonnet-5`
// if we need more depth. Haiku 4.5 does NOT support adaptive thinking or the
// `effort` parameter, so we send a plain non-streaming request. Non-streaming is
// intentional — coach messages should arrive all at once, like a real text.
import Anthropic from 'npm:@anthropic-ai/sdk';

export const COACH_MODEL = 'claude-haiku-4-5';

export function anthropic(): Anthropic {
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY');
  if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');
  return new Anthropic({ apiKey });
}
