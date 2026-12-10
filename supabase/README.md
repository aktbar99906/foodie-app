# Supabase setup

The app's shared data lives in a Supabase project (Postgres + Auth + Storage).
Everything below is done once, in the Supabase dashboard and in Netlify.

## 1. Create the database tables

Supabase dashboard > **SQL Editor** > **New query** > paste all of
[`migrations/0001_init.sql`](migrations/0001_init.sql) > **Run**. It should say "Success. No rows returned".

This creates the tables, the security rules (Row Level Security on every table), the `photos`
storage bucket and live updates for chat, friend requests and group votes.

## 2. Sign-in settings

Authentication > **URL Configuration**:

- Site URL: `https://effortless-tartufo-72dc53.netlify.app`
- Redirect URLs: add `https://effortless-tartufo-72dc53.netlify.app/**` and `foodieapp://**`

Authentication > **Sign In / Providers** > Email: "Confirm email" is on by default. Supabase's
built-in mailer only sends a few emails per hour, which is fine for testing. Before launch, set up
your own SMTP sender (Authentication > Emails > SMTP Settings), for example Resend or Brevo.

## 3. Give the app its keys

Project Settings > **API** (or **API Keys**): copy the **Project URL** and the **anon / publishable** key.
Never use the `service_role` / secret key or the database password in the app.

- Netlify: Project configuration > Environment variables > add
  `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`, then Deploys > Trigger deploy.
- Local: put the same two lines in `.env` (see `.env.example`).

## What is stored where

| Table | What | Who can read | Who can change |
| --- | --- | --- | --- |
| profiles | name, handle, city, bio, colour, taste survey | signed-in users | the owner |
| places | restaurants that someone rated, photographed or used | signed-in users | anyone can add |
| ratings | scores, review, questionnaire answers | signed-in users | the owner |
| follows | who follows whom | signed-in users | the follower |
| friendships | requests and friends | the two people | requester sends, the other accepts, either removes |
| messages | chat | the two people | only friends can write |
| games, game_results | food games and how often each dish won | signed-in users | creator; wins only via `record_win()` |
| dish_photos | your own photo for a dish in a game | only you | only you |
| routes, saved_routes | foodie routes | signed-in users / only you | creator / only you |
| votes, vote_ballots | group votes | the invited people | creator ends it; members vote while open |
| place_photos + bucket `photos` | place albums, dish photos | everyone with the link | uploader (own folder only) |

The built-in guide places, guide routes and the Eat&Meet games ship inside the app; a guide
place is copied into `places` the first time someone rates it.
