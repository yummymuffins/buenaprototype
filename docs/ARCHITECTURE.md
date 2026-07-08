# Architecture — Buena Coach

## Hypothesis
Accountability is the missing piece in fitness apps for older adults. The wedge is
the layer that notices when someone drifts and gently pulls them back.

## Shape
```
┌────────────────────────── React Native app (Expo SDK 56) ──────────────────────────┐
│ app/            expo-router routes (auth gate, sign-in, chat)                        │
│ src/chat        MessageBubble · TapOptions · ChatList · Composer (big, legible UI)   │
│ src/features    intake (tap flow) · coach (orchestrator) · session · plan (mirror)   │
│ src/data        exercise-library.json (bundled, OTA-updatable)                       │
│ src/lib         supabase client · api (Edge Fn wrappers) · auth · sentry             │
│  UI + our-backend calls + exercise library ONLY. No secrets.                         │
└───────────────────────────────────────────┬─────────────────────────────────────────┘
                                            │ supabase-js (URL + anon key)
┌───────────────────────────────────────────▼─────────────────────────────────────────┐
│ Supabase                                                                             │
│  Auth        Sign in with Apple (primary) + email/password (fallback)                │
│  Postgres    profiles · plans · plan_sessions · messages · outreach_state (+ RLS)    │
│  Edge Fns    coach-reply · generate-plan · daily-outreach   ← Anthropic key lives here│
│  pg_cron     daily 6pm PT → daily-outreach                                            │
└───────────────────────────────────────────┬─────────────────────────────────────────┘
                                            │ Anthropic TS SDK (server-side only)
                                   Claude Haiku 4.5 (non-streaming)
```

## Security boundary (non-negotiable)
- Anthropic API key + all secrets: Edge Function env only (`supabase secrets set`).
  Never in the app; never `EXPO_PUBLIC_`.
- Client holds only: UI, exercise library, Supabase URL + anon/publishable key,
  Sentry DSN — all publishable by design; RLS protects the data.
- Plan generation lives server-side in `generate-plan` (business logic we don't want
  reverse-engineered); the bundled library is display/selection input only.

## Data model
`profiles` (goal, activity, sessions/week, preferred_time, considerations[],
timezone, expo_push_token) · `plans` · `plan_sessions` (embedded `exercises` jsonb,
status) · `messages` (coach/user, kind, options) · `outreach_state` (stage,
last_outreach_date, backoff_until). RLS: every table restricted to `auth.uid()`.

## Accountability state machine (daily-outreach)
```
none ──miss──▶ first ──ignored 24h──▶ second ──ignored──▶ backoff ──~4 days──▶ first
  ▲                                                                              │
  └──────────────── any user response (completed session or chat) ──────────────┘
```
Runs daily; per user: mark yesterday's missed session, skip if outside local
8am–8pm, advance the stage, deliver via Expo push **and** an in-chat `messages` row
(so outreach is visible even without notification permission).

## LLM
`coach-reply` calls Claude **Haiku 4.5** (`claude-haiku-4-5`) with a warm
older-adult coach system prompt, **non-streaming** so messages arrive like a real
text. Swap to `claude-sonnet-5` for more depth by changing `COACH_MODEL` in
`supabase/functions/_shared/anthropic.ts`.

## Build order (brief phases)
1. **Phase 1** — auth, intake, chat + Claude, plan generation, session completion.
2. **Phase 2** — push registration + `daily-outreach` accountability loop.
3. **Phase 3** — tone polish, edge cases, PostHog analytics.

## Known TODOs (scaffold → product)
- Persist intake answers to `profiles`; call `generate-plan`/`coach-reply` from the
  chat (seams in `src/lib/api.ts`); register + store the Expo push token.
- Keep `src/features/plan/generate.ts` and `supabase/functions/_shared/plan.ts` in
  sync (client mirror ↔ server canonical), likewise the two `exercise-library.json`.
- PostHog product analytics (Phase 3).
