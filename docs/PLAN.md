# wiat: build plan

## Product

A daily food ledger, mobile first, for iOS and Android.

- **Text:** type "2 rotis, dal, a bowl of curd". wiat lists each food with its portion, calories, protein and fiber, and you add it to the day.
- **Photo:** take or choose a photo of your plate. wiat lists every food it can see, one by one, with the same details.
- **Ledger:** see today's calories, protein and fiber against your targets, browse earlier days, and open or delete a meal.
- **The key three:** calories, protein and fiber are shown at a glance everywhere. Carbs, fat, sugar and sodium are kept behind "Show more" (see DESIGN.md).

The app is called **wiat**, always lowercase. The app never spells out what the name stands for.

## Stack

| Concern | Choice | Why |
|---|---|---|
| App | Expo SDK 58, React Native 0.88, TypeScript strict | One codebase for iOS and Android, runs in Expo Go, builds with EAS |
| Navigation | Expo Router (Stack): `index`, `review` (modal sheet), `entry/[id]`, `settings` | Native stack: iOS large titles and form sheets, Android back |
| Icons | `expo-symbols` `SymbolView` | SF Symbols on iOS, Material Symbols on Android and web |
| Analysis | DeepSeek chat completions over `fetch` (OpenAI-compatible), JSON mode (`response_format: json_object`), validated with zod. `deepseek-flash` (default, the only model that reads images); `deepseek-v4-pro` for typed meals | Vision plus a schema-validated JSON list of foods, at very low cost |
| Images | `expo-image-picker` (camera and library), `expo-image-manipulator` (downscale to 1280px JPEG for the API, plus a 192px thumbnail) | Small payloads, fast uploads |
| State | `zustand` + `persist` over `@react-native-async-storage/async-storage` | Simple, local-first ledger |
| Secrets | `expo-secure-store` for the API key (web: `localStorage`) | The key never leaves the device except to DeepSeek |
| Feel | `expo-haptics`, Reanimated 4 layout animations, `react-native-svg` for the ring | Native feedback, purposeful motion |

**API key note.** This is a personal app, so the user pastes their own DeepSeek API key in Settings and the app calls DeepSeek directly. If the app is ever distributed to others, move the call behind a small server (Expo Router API route or a worker) so no key ships in the client.

## Architecture

```
src/
  app/                 routes (Expo Router)
    _layout.tsx        Stack, theme, gesture root, hydrate store
    index.tsx          Today
    review.tsx         analysis sheet
    entry/[id].tsx     meal detail
    settings.tsx
  components/
    ui/                kit: Icon, AppText, Button, IconButton, Card, ProgressRing,
                       MacroBar, Skeleton, Stepper, Pressable (ripple + haptics)
    today/             WeekStrip, DaySummary, EntryRow, Composer, EmptyDay
    review/            FoodItemCard, AnalyzingState, ReviewFooter
  lib/
    types.ts           domain contract (lead-owned)
    nutrition.ts       scale, sum, round, format helpers
    dates.ts           local day keys, week math, labels
    ai.ts              analyzeMeal(): DeepSeek call + schema + error mapping
    image.ts           pick/capture, downscale, thumbnail
    secrets.ts         API key get/set/remove
    haptics.ts         platform-safe haptic helpers
  store/
    ledger.ts          persisted: entries, goals, model, selectedDate
    draft.ts           in-memory: the meal being analyzed and reviewed
  theme/
    tokens.ts          palette, type, space, radius (lead-owned)
    useTheme.ts        light/dark palette hook
docs/
  DESIGN.md            binding design spec
  PLAN.md              this file
```

Data flow: Composer or camera → `draft.start(input)` → `router.push('/review')`. Review watches `draft.status` (`analyzing` → `ready` | `error`). "Add to Today" calls `ledger.addEntry(draft.toEntry(date))`, then `draft.clear()` and `router.back()`.

## Pipeline

The lead (Opus) wrote the plan, the design spec and the contracts (`types.ts`, `tokens.ts`). The coding is done by Haiku 5.5 subagents, each owning a disjoint set of files:

- **Phase 1, in parallel**
  - **A, data:** `lib/nutrition.ts`, `lib/dates.ts`, `lib/ai.ts`, `lib/image.ts`, `lib/secrets.ts`, `lib/haptics.ts`, `store/ledger.ts`, `store/draft.ts`
  - **B, UI kit:** `theme/useTheme.ts`, `components/ui/*`
- **Phase 2, in parallel** (builds on A and B)
  - **C, Today:** `app/_layout.tsx`, `app/index.tsx`, `app/entry/[id].tsx`, `components/today/*`
  - **D, Review and Settings:** `app/review.tsx`, `app/settings.tsx`, `components/review/*`
- **Review:** after each phase, the lead reviews the diff against DESIGN.md and this plan. Each finding goes back to the agent that owns the file, which fixes it. This repeats until clean.
- **Verify:** `tsc --noEmit`, `expo lint`, `expo-doctor`, then the web build in the browser pane at phone width, in light and dark.

## Running it

```
npm install
npx expo start      # scan the QR code with Expo Go (iOS / Android)
```

Then paste your DeepSeek API key in Settings.

## Change: the key three (calories, protein, fiber)

- **Lead:** `types.ts` adds `Goals.fiber` (default 30 g), `KEY_NUTRIENTS` and `MORE_NUTRIENTS`. `tokens.ts` replaces the `carbs` and `fat` colors with one `fiber` color (sage). DESIGN.md gains "The key three". The app is renamed wiat in `app.json` and the docs.
- **Phase 1, in parallel**
  - **A, data:** ledger migration to version 3 (adds the fiber goal), plus prompt emphasis on fiber.
  - **B, kit:** `Disclosure` and `NutrientGrid`.
  - **E, hero:** rename to wiat and show the key three.
- **Phase 2, in parallel**
  - **C, Today:** summary, rows and the entry screen.
  - **D, Review and Settings:** item card, skeleton, footer total and targets.
- **Review, fixes, verify** as before. The persisted storage key `ate-ledger-v1` stays as it is so logged meals survive the rename.
