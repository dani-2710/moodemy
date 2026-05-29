# Moodemy

Moodemy is an Expo React Native app for classroom engagement intelligence. Students join a live lecture with a short code and submit mood signals; instructors see realtime analytics, engagement trends, insight cards, and replayable lecture timelines.

## Product Rules

- Engaged: green
- Neutral: gray
- Bored: orange
- Confused: red
- Primary theme: purple/blue gradient

## Tech Stack

- Expo Router with React Native and TypeScript
- Expo SDK 54 with React 19.1 and React Native 0.81
- Supabase Auth, Postgres, Row Level Security, and Realtime
- Zustand for auth and offline state
- React Query provider for API caching
- AsyncStorage and NetInfo for offline vote queueing
- SVG-based mobile charts

## Structure

```text
src/
  app/          Expo Router screens and route groups
  components/   reusable UI and chart components
  hooks/        app hooks
  services/     offline synchronization services
  lib/          Supabase client and shared integrations
  store/        Zustand stores
  utils/        mood/session helpers
  types/        shared TypeScript and Supabase database types
  charts/       chart exports
  sockets/      realtime Supabase channel helpers
```

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env`:

   ```bash
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
   ```

3. In Supabase SQL Editor, run:

   ```bash
   supabase_schema.sql
   ```

4. Start the app:

   ```bash
   npm run start
   ```

## Supabase Notes

The schema creates profiles, sessions, votes, analytics snapshots, RLS policies, signup profile provisioning, vote aggregation triggers, and realtime publication entries for `sessions`, `votes`, and `analytics_snapshots`.

## Verification

```bash
./node_modules/.bin/tsc --noEmit
```
