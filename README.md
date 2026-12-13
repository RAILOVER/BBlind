# BBlind

BBlind is an anonymous, avatar-first chat app. People meet without a camera, choose together when to reveal photos, and can keep in touch afterward.

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env` and set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`. RevenueCat keys are optional for local web development.
3. Start the app with `npm run web` or `npm start`.

The Expo Router routes live in `src/app/`. Shared UI, hooks, state, and service code live in `src/ui/`, `src/hooks/`, `src/stores/`, and `src/services/`. The 3D avatar renderer is in `src/features/avatar/`; lists use its SVG `AvatarThumb` instead of creating a GL context per row.

Supabase migrations and generated client types are stored in `supabase/migrations/` and `src/lib/database.types.ts`. The migrations are the server-authoritative contract for profiles, matching, messaging, reveals, contacts, photos, moderation, and purchases.

## Match bot

`npm run bot` starts a local anonymous test partner. The bot reads the Supabase URL and anon key from `.env`, accepts the terms, adds its sample photo, and joins matchmaking. It replies to messages, sends occasional reactions, and participates in reveal and contact flows. Stop it with Ctrl-C; it leaves the matchmaking queue before exiting.

## Store release checklist

- Configure RevenueCat products `bblind_reveal_1`, `bblind_skin_visor`, `bblind_skin_headphones`, `bblind_skin_halo`, `bblind_skin_jacket`, `bblind_skin_hair_pink`, and `bblind_skin_hair_blue` in App Store Connect and Google Play.
- Set `EXPO_PUBLIC_REVENUECAT_IOS_KEY` and `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` in the build environment. Configure `REVENUECAT_WEBHOOK_SECRET` for the Supabase Edge Function and deploy `supabase/functions/revenuecat-webhook` as part of the release process.
- Verify account deletion, privacy and terms copy, age gating, photo permission text, restore/purchase behavior, moderation escalation, and support contact details before submission.
- Test photo selection and synchronized reveals on physical iOS and Android devices, then submit builds through Expo Application Services.
