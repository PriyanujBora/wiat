# wiat

A food ledger for the gym. Type what you ate or photograph your plate. wiat lists each food with its portion, calories, protein and fiber, and adds the meal to your day. Carbs, fat, sugar and sodium sit behind "Carbs, fat and more".

New users answer a few questions (goal, training days, body, diet) and get daily calorie, protein and fiber targets with the reasoning shown. Today then helps them hit those numbers: **Log again** re-adds a usual meal in one tap with the same numbers, a **protein to go** card suggests Indian foods that close the gap for their diet, and a streak and a **Your week** screen show progress. Meals can be backed up under a restore code and shared as an image card.

Built with Expo SDK 58 for iOS, Android and the web. Meals are analyzed by DeepSeek (`deepseek-flash`) through a small Cloudflare Worker in `worker/`, which holds the API key and the daily quota. The same Worker serves the web app.

## Run it locally

```
npm install
cp .dev.vars.example .dev.vars     # then put a DeepSeek API key in it
npm run db:migrate:local
npx expo export --platform web     # the Worker serves dist/, so it must exist
npm run api:dev                    # the API, on http://localhost:8787
npx expo start                     # the app; .env.development points it at the API
```

On a phone with Expo Go, `localhost` is the phone itself. Put `EXPO_PUBLIC_API_URL=http://<your computer's LAN IP>:8787` in `.env.development.local` and start the API with `npx wrangler dev --ip 0.0.0.0`.

## Deploy

One Worker serves the exported web app and `/api/*`. Once:

```
npx wrangler login
npx wrangler d1 create wiat              # copy the database_id it prints into wrangler.jsonc
npm run db:migrate:remote
npx wrangler secret put DEEPSEEK_API_KEY
npx wrangler secret put IP_SALT          # any long random string
```

Then for every release:

```
npm run deploy                           # expo export --platform web && wrangler deploy
```

## The API

- `POST /api/analyze-meal` takes `{ "text"?, "imageBase64"? }` (a base64 JPEG) and an `X-Wiat-Device` header, a random id per install. It returns the foods, or `{ "error": { "kind", "message" } }` with a message written for people. The wire format lives in `src/lib/contract.ts`, shared by the app and the Worker.
- **Quota:** 10 analyses per device and 60 per hashed IP per day, reset at midnight IST. The IP limit is higher because Indian carriers put many phones behind one IP. Failed analyses don't count. Change the limits in `wrangler.jsonc`.
- **Origins:** browsers can call the API from the Worker's own origin, from `ALLOWED_ORIGINS`, and from localhost when `ALLOW_LOCALHOST=true` (set only in `.dev.vars`). Requests without an `Origin` header, such as native apps, are allowed; the quota is what limits them.
- Bodies over 2 MB are refused.
- `POST /api/feedback` stores an "Estimate off? Flag meal" report: the reason, an optional note and the meal's foods with their numbers (never the photo). Up to 30 a day per device.
- `POST /api/waitlist` adds `{ "email", "platform" }` to the native-app waitlist. Each email is stored once, and the answer is the same whether it was new or not. Up to 5 a day per device.
- `POST /api/backup` saves `{ "code", "snapshot" }` under a restore code (16 characters, shown as four groups). Only a SHA-256 of the code is stored. Saving again with the same code replaces the snapshot. Up to 200 a day per device.
- `POST /api/restore` takes `{ "code" }` and returns `{ "snapshot", "savedAt" }`, or a 404 when no backup has that code. Every attempt counts against 20 a day per hashed IP, so codes can't be searched.
- **Analysis cache:** typed meals (no photo) are stored in D1 for 30 days, keyed by the lowercased, trimmed text. The same words get the same answer with no DeepSeek call and no quota used. Bump the `v1` prefix in `worker/cache.ts` whenever the system prompt in `worker/deepseek.ts` changes.
- **Model:** `deepseek-flash` for photos and text, with thinking off. The system prompt never changes, so DeepSeek's context cache serves it after the first request.
- The Workers free plan allows 10 ms of CPU per request. Waiting on DeepSeek doesn't count toward it. If large photo uploads hit the limit, the paid plan removes it.

## The web app

- `public/index.html` is the page template: the manifest link, Apple Home Screen tags, `viewport-fit=cover`, and a small script that keeps bottom bars above the iOS keyboard. `public/manifest.json` and `public/icons/` make it installable.
- After the first meal, Today offers "Add wiat to your Home Screen" (Android install dialog, or Share instructions on iPhone).
- Meals are stored in `localStorage`. wiat asks the browser to keep it (`navigator.storage.persist()`) after the first meal; Home Screen apps on iOS are also exempt from Safari's clean-up of unused sites.

## Beta data

```
npm run beta:export                # feedback and waitlist from the deployed database, as CSV in exports/
npm run beta:export -- --local     # the same from the local database
```

`exports/` is git-ignored because the waitlist holds testers' emails. Apply new migrations to the deployed database with `npm run db:migrate:remote` before deploying a Worker that needs them.

## Docs

- [docs/PLAN.md](docs/PLAN.md): architecture, stack and build pipeline
- [docs/DESIGN.md](docs/DESIGN.md): the original design spec (platform rules, the key three, Review)
- [docs/V2.md](docs/V2.md): the v2 plan and design language; wins where it disagrees with DESIGN.md

## Notes

- Store builds: `npx eas-cli@latest build --platform ios|android`. Native builds need `EXPO_PUBLIC_API_URL` set to the deployed Worker's URL, and `EXPO_PUBLIC_SITE_URL` set to the public web address so the share card can name it (the web app uses its own origin).
