# Setup — Buena Coach

An AI fitness coach + accountability partner for older adults. React Native (Expo
SDK 56) + Supabase (Postgres, Auth, Edge Functions) + Claude Haiku 4.5.

> **Security:** the Anthropic API key and any secrets live ONLY as Supabase Edge
> Function secrets — never in the app, never `EXPO_PUBLIC_`. The app ships only UI,
> the exercise library, the Supabase URL + anon (publishable) key, and calls to our
> own backend.

## 1. Prerequisites
- Node ≥ 20.19.4, npm
- [Supabase CLI](https://supabase.com/docs/guides/cli) (`brew install supabase/tap/supabase`)
- An Anthropic API key, a Supabase project
- (For iOS/TestFlight) an Apple Developer account ($99/yr) + EAS CLI (`npm i -g eas-cli`)

## 2. Install & client env
```bash
npm install
cp .env.example .env
```
Fill `.env` with your **publishable** values (safe in the client):
```
EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key>
EXPO_PUBLIC_SENTRY_DSN=            # optional
```

## 3. Database
```bash
supabase link --project-ref <ref>
supabase db push          # applies supabase/migrations/0001_init.sql (schema + RLS)
```

## 4. Edge Functions + the Anthropic secret
```bash
# Server-only secret — NOT in the app, NOT EXPO_PUBLIC_
supabase secrets set ANTHROPIC_API_KEY=sk-ant-...

supabase functions deploy coach-reply
supabase functions deploy generate-plan
supabase functions deploy daily-outreach
```
`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are injected
into functions automatically.

Smoke-test:
```bash
supabase functions invoke coach-reply --no-verify-jwt \
  --body '{"profile":{"name":"Pat","goal":"feel_energetic"},"history":[{"role":"user","body":"Hi"}]}'
```

## 5. Scheduled outreach (pg_cron)
In the Supabase SQL editor, set the function base URL + service key, then schedule
the daily job (the SQL is in `supabase/migrations/0001_init.sql`, commented at the
bottom):
```sql
alter database postgres set app.functions_base_url = 'https://<ref>.functions.supabase.co';
alter database postgres set app.service_role_key   = '<service-role-key>';
-- then run the cron.schedule('daily-outreach', ...) block from the migration
```
It runs daily ~6pm Pacific; the function itself skips users outside their local
8am–8pm window.

## 6. Run the app
```bash
npx expo start           # press i / a for simulators, or scan the QR in Expo Go
npx expo start --web     # browser preview (Apple sign-in is native-only; use email)
```
Without a filled `.env`, the sign-in screen offers a **"Preview the coach"** button
that runs the intake→plan→session flow entirely on-device.

## 7. Ship (TestFlight)
```bash
eas login && eas init
eas build --platform ios --profile production
eas submit --platform ios          # uploads to App Store Connect / TestFlight
eas update --branch production      # OTA JS updates between builds
```

## What's real vs stubbed in this scaffold
- **Working now:** Expo app boots; intake tap-flow → on-device plan generation →
  session walk; schema + RLS; three Edge Functions written and deployable.
- **Wire-up remaining (Phase 1 finish):** persist the intake profile to `profiles`,
  call `generate-plan`/`coach-reply` from the chat (the seams are in
  [src/lib/api.ts](../src/lib/api.ts)), and register the Expo push token.
