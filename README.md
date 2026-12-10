# Foodie

A social food rating app: rate restaurants, see your own and your friends' ratings on a map, play and create "Which would you eat?" bracket games, explore top places and follow foodies.

One codebase runs on **iPhone, Android and the desktop browser** (Expo + React Native + Expo Router).

## Status

The app runs in one of two modes:

- **Online (Supabase)**, when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are set: real accounts with confirmation and password-reset emails, and shared data (ratings, places, friends, chat, games, routes, group votes, photos). Setup: [supabase/README.md](supabase/README.md).
- **Local demo**, without those keys: sample users and data, saved only on the device. The phone-frame artifact uses this mode, because it cannot reach outside servers.

Password rules: 8 to 18 characters, at least 1 capital letter and at least 1 symbol.

| Page | What works now |
| --- | --- |
| Home (map) | Pins for your ratings and your friends' ratings, filters, tap a pin for the review, "Rate" a place |
| Games | List of games, play a bracket to a winner, share the result, create your own game |
| Explore | Most recommended places by average score, follow and unfollow foodies |
| Profile | Your details, stats, your ratings and your games |

Next: profile editing (city, bio), push notifications, then the admin panel for managing content and reports.

## Run it

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
npm install
npx expo start
```

Then:

- **On your phone:** install the **Expo Go** app from the App Store or Google Play and scan the QR code shown in the terminal.
- **On your computer:** press `w` in the terminal to open the app in your browser. On the web the map is a simple preview; the full map shows on phones.

## Project layout

```
app/                 screens (Expo Router: each file is a page)
  (tabs)/            Home map, Games, Explore, Profile
  game/[id].tsx      play a bracket game
  create-game.tsx    create a game
  rate.tsx           rate a place
  (auth)/            welcome, register, sign in, forgot password
components/          shared UI and the map (native and web versions)
src/data/sample.ts   sample restaurants, users, ratings and games
src/state/           app state, saved on the device
src/theme.ts         colours
```

## Android phone preview

- Netlify: the app inside an Android phone frame is served at `/phone/`.
- Claude artifact: `npm run build:android-frame`, then publish `web-android/index.html` and `web-android/app.html`.
