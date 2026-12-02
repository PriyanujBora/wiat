# wiat: design spec

wiat is a food ledger for someone who just joined a gym. You write what you ate or photograph your plate. wiat lists each food with its calories, protein and fiber and adds the meal to today's ledger.

The name is always written **wiat**, in lowercase. Never spell out what it stands for anywhere in the app.

This spec is binding. When a choice isn't covered here, pick the quieter option.

> **v2 note:** [V2.md](V2.md) supersedes this file wherever they disagree: the warm paper palette and serif display type, radii, black pill buttons, onboarding, Log again, the protein coach, streaks, Your week, backup and sharing. Sections below that v2 does not touch (the key three, platform rules, accessibility, motion, Review behavior, the web shell, flag and waitlist) still apply.

## The one idea

**It reads like a real, shipped app from a good studio. Every screen has one thing the eye lands on, the words are few and real, and every motion has a cause.**

These rules come from Benji Taylor's *Stageshow* craft guide, applied to a real app instead of a faux one. The five ways it fails:

- **Too much.** Numbers everywhere, every row dense. The more detail, the more it looks generated.
- **Flat.** Every object the same weight in the same bordered card. The eye has nowhere to land.
- **Boxed.** Cards inside cards inside cards. Compose with space, proportion and surface, not more boxes.
- **Bland.** Gray-on-gray with a default blue. wiat has one warm accent (persimmon) on warm neutrals.
- **AI slop.** Sparkles, wands, stars, purple gradients, glowing orbs, "✨ AI-powered", emoji as icons, invented logos (a letter in a colored square). **None of these, anywhere.** Show what the analysis does (it lists foods and numbers). Don't decorate it.

## The key three

A gym-goer checks three numbers: **calories, protein and fiber.** Those are the only nutrients shown at a glance, on every screen. Carbs, fat, sugar and sodium are still estimated and stored, but they sit behind one toggle, **Carbs, fat and more**.

- **The toggle** is one pattern everywhere, from the kit's `Disclosure` component: a quiet text button, "Carbs, fat and more" / "Show less" in `footnote` semibold `inkSecondary`, with a 13px `chevron.down` / `expand_more` (`chevron.up` / `expand_less` when open). It is at least `hitTarget` tall, has `accessibilityRole="button"` and `accessibilityState={{ expanded }}`. Opening it fades the content in (`FadeIn`, `motion.fast`), and the surrounding layout moves with `LinearTransition`. It starts closed. **At most one per screen** (Apple HIG, Disclosure controls): on Review a single toggle above the list opens every card.
- The hidden nutrients show in the kit's `NutrientGrid`: a two-column grid of label (`footnote` `inkSecondary`) over value (`subhead` semibold, tabular), in the order carbs, fat, sugar, sodium (`MORE_NUTRIENTS` in `types.ts`). There are no bars and no colors there.
- Units: kcal, grams for protein, fiber, carbs, fat and sugar, and mg for sodium.

## Platform

- **One codebase (Expo / React Native) that follows each platform's conventions.**
- **iOS (Apple HIG):** large title on Today that collapses on scroll. Review opens as a sheet with a grabber. Swipe back works. SF Symbols. Haptics: light impact on taps that change state, success notification when a meal is added, selection feedback on the day strip.
- **Android (Material 3):** Roboto. Ripple feedback on pressables (`android_ripple`, bounded, color `separator`). Material Symbols. Edge to edge. The system back button closes sheets. Touch targets are 48dp.
- **Icons come only from `expo-symbols` `SymbolView`,** through our `Icon` component, with `name={{ ios: 'sf.name', android: 'material_name', web: 'material_name' }}`. That gives SF Symbols on iOS and Material Symbols on Android and web. Never draw a glyph by hand. Never use emoji as an icon. Use one size per context: 20 in buttons, 17 inline, 24 in the toolbar.
- **Type:** the system font only (SF Pro / Roboto), sizes from `type` in `src/theme/tokens.ts`. Use sentence case. Hierarchy comes from size, one weight step and spacing. Every number gets `fontVariant: ['tabular-nums']`.
- **Dark mode is first class.** Every color comes from the palette via `useTheme()`. Never hard-code a hex in a component.
- **Dynamic Type:** text scales (leave `allowFontScaling` on). Layouts use flex, wrap and `minHeight`, never a fixed `height` or `width` around text. The one exception is the week strip, whose seven columns cap at 1.5× (`maxFontSizeMultiplier`) and size their circles from the current text scale.
- **Contrast:** text up to 17pt needs 4.5:1 against its background; bold or 18pt+ text needs 3:1. Words people must read use `ink` or `inkSecondary` (≥ 4.99:1 on every light surface). `inkTertiary` is for disabled days and decorative marks only, never placeholders, footers or hints.
- **Accessibility:** every icon-only button has `accessibilityLabel` and `accessibilityRole="button"`. Rings and bars expose `accessibilityLabel` with the real values, e.g. "Protein 86 of 140 grams".

## Color

- **Ground:** warm paper `background`, white `surface` cards. In dark mode depth comes from lighter surfaces, not shadows.
- **One accent:** persimmon `accent`. Use it for the calorie arc, the selected day disc and inline links. Nothing else.
- **The primary button is `primary`** (ink on light, near-white on dark) with `onPrimary` text: a solid, calm, Apple-like control. It is not accent-colored.
- **The two key nutrients have fixed colors everywhere:** `protein` blue and `fiber` sage. Protein was moved off orange so it never reads as the persimmon accent (one color, one meaning). The same color appears on the bar, the dot and the legend. Nothing else uses these colors. Carbs, fat, sugar and sodium have no color; they are plain text behind the toggle.
- **No gradients, no glows, no translucent overlaps.** One soft shadow at most, only on light-mode cards: `shadowOpacity 0.04, radius 12, y 2`, Android `elevation 0` with a hairline border instead.
- Status colors (`danger`, `success`) mean status only.

## Shape and space

- 4pt grid (`space`). Words keep at least a 16px inset from card edges and 20px from screen edges.
- Radii: cards 22, controls 14, chips 8. Set `borderCurve: 'continuous'` on iOS on every rounded view. Nested shapes follow outer radius = inner radius + padding.
- A title sits closer to its subtitle (4px) than to the next row (12px+). Whitespace groups things; lines are never spread to fill a frame.
- Columns line up: list rows share one layout, numbers right-aligned in a fixed-width track.
- No near-tangents: edges either align exactly or sit at least 8px apart.

## Restraint

- **One number gets to be big** on Today: calories eaten. Protein and fiber get bars. Everything else is regular text behind the toggle.
- **Count the real strings per screen.** If a row has more than a title, a secondary line and one right-side value, cut something.
- **Progress ring:** one track and one arc with round caps, never segmented. The number is centered on its digits.
- **Nutrient bar:** a 6px rounded track with the nutrient color fill, the label left and `86 / 140 g` right. The unit stays on the same line as its number. Only protein and fiber have bars.
- **No "AI" labels.** The analyzing state says "Reading your plate…" (photo) or "Working out the macros…" (text). It shows a skeleton in the content's own geometry, not a spinner in a void and not a sparkle.
- **Empty state:** two short lines of quiet text and nothing else. No illustration, no emoji.

## Motion

- Use Reanimated layout animations (`FadeIn`, `FadeInDown.springify().damping(18)`, `LinearTransition`) and keep them short (`motion` tokens).
- Food items in review arrive one after another, staggered 45ms, as the analysis lands. That's the payoff, so give it a beat.
- When an entry is added or removed, the list rows move to make room (`LinearTransition`). They never jump.
- Numbers changing in place (totals when servings change) animate their arc and bar widths. Text values just update; don't count up.
- Respect Reduce Motion: Reanimated's `ReduceMotion.System` is the default, so keep it on.

## Screens

### Today (`src/app/index.tsx`)

Top to bottom:

1. **Header.** iOS: native large title "Today" (or "Yesterday", or "Mon 24 Nov" for other days), with a settings gear (`gearshape` / `settings`) as the header right item. Android: a top app bar with the same title and an icon button.
2. **Week strip.** Seven days (Mon–Sun) of the week containing the selected day. Each day shows its weekday initial over its date number. The selected day sits on a solid accent disc (a circle) with white text. Days with entries get a 4px dot under the number in `inkTertiary`. Swipe the strip horizontally to change weeks. Tapping a day selects it, with selection haptics. Future days are disabled (`inkTertiary`).
3. **Summary card.** Left side: the big calorie number (`display`), with "of 2,200 kcal · 1,155 left" under it in `subhead` `inkSecondary`. Right side: a 76px progress ring, 8px stroke, accent arc, showing the percentage of the calorie goal. The ring has no text inside; the line under the big number reads "of 2,200 kcal · 1,155 left", or "· 120 over" in `danger` semibold. Below, separated by 16px: two bars, Protein and Fiber, against their goals. Under them, the `Disclosure` (Carbs, fat and more). Open, it shows a `NutrientGrid`: Carbs `147 / 240 g`, Fat `39 / 70 g`, Sugar `12 g`, Sodium `1,240 mg`.
4. **Ledger.** A section label "Meals" in `footnote` uppercase `inkSecondary` (iOS grouped-list style; Android sentence case `title3`). Then the entries for the day, newest last. Each row shows:
   - Leading: a 44px thumbnail (rounded 10) for photo entries, or a 44px `raised` circle with a meal-time symbol for text entries: `sunrise` / `wb_twilight` before 11:00, `sun.max` / `sunny` before 16:00, `moon` / `dark_mode` after 16:00.
   - Title (`headline`) over "8:42 am · 32 g protein · 6 g fiber" (`footnote`, `inkSecondary`, tabular).
   - Trailing: kcal in `headline` tabular, right-aligned.
   - Tap opens the entry. iOS long-press gives a context menu with Delete; Android long-press asks to confirm the delete in an alert.
5. **Empty day.** Centered in the remaining space: "Nothing logged yet" (`headline`, `inkSecondary`) and "Type what you ate, or snap your plate." (`subhead`, `inkTertiary`).
6. **Composer (docked at the bottom, above the keyboard and the home indicator).** A rounded `raised` field (radius 22, min height 44, multiline up to 4 lines) with placeholder "What did you eat?". On its left sits a 44px camera icon button (`camera` / `photo_camera`). Pressing it opens an action sheet (iOS `ActionSheetIOS`; Android/web a simple `Alert` with buttons) offering Take photo / Choose from library. On its right sits a 32px circular send button in `primary` with an arrow up (`arrow.up` / `arrow_upward`), visible only when there is text. On iOS 26+, when `isLiquidGlassAvailable()` from `expo-glass-effect` is true, the composer bar background is a `GlassView`. Otherwise it is `background` with a top hairline. Submitting starts analysis and opens Review. Entries always log to the selected day.

### Review (`src/app/review.tsx`, a modal sheet)

- iOS presentation `formSheet` with the grabber visible, detents `[0.92]`, corner radius 28. Android presentation `modal` (slides up).
- Top: the photo (if any) at full width, height 200, radius 22, inside 20px gutters. For text input, show the user's words in a quiet `raised` bubble.
- **Analyzing:** three skeleton item cards at the real card geometry (title bar 60% width, portion bar 35%, two value bars for protein and fiber) with a soft opacity pulse. The status line reads "Reading your plate…" or "Working out the macros…".
- **Way out:** a top bar with **Cancel** (iOS, web) or a close ✕ (Android). Once a meal is analyzed, Cancel, swipe-down and Android back all ask first: "Discard this meal?" with **Discard meal** (destructive) and **Keep editing** (an action sheet on iOS, an alert on Android). "Add to Today" never asks.
- **Ready:**
  - The meal title is an editable `title2` text input with no visible border until focused.
  - A caveat line, if the model gave one, in `footnote` `inkSecondary`.
  - The item list, one card per food:
    - Name (`headline`), then the portion "1 cup · ~180 g" (`subhead` `inkSecondary`).
    - kcal on the right (`headline` tabular).
    - A row with the two key values, colored 6px dots: "● 32 g protein  ● 6 g fiber". When the list's one toggle is open, a `NutrientGrid` of carbs, fat, sugar and sodium for this item at its current servings.
    - A stepper (− 1× +, steps of 0.5, min 0.5, max 10) to adjust servings.
    - A remove button (`xmark` / `close`, 32px, `inkTertiary`).
    - Low-confidence items show "Estimate" in `caption` `inkSecondary` next to the portion. No warning icons.
  - A sticky footer holds the total line "Total  640 kcal · 42 g protein · 9 g fiber" and the full-width primary button "Add to Today" (or "Add to Mon 24 Nov"), height 52, radius 14. Pressing it adds the entry, gives success haptics, dismisses the sheet, and the new row animates into Today.
  - An "Add item" text button lets you type one more food. It runs a text-only analysis and appends the result to the list.
- **Error:** the specific human message (see `AnalysisError` kinds) and a "Try again" secondary button. For `daily-limit` ("That's all 10 meal analyses for today. More unlock at midnight."), the button is "Done" and closes the sheet. For `no-food`: "I couldn't find food in this photo." with Retake.

### Entry (`src/app/entry/[id].tsx`)

- Pushed screen. The title is the meal name. It shows the thumbnail if any and the time logged.
- The same summary as Review in read-only form: items with portion, servings, kcal, and the protein and fiber dots.
- A totals card: the key three in one row of three equal columns, each a value (`title3` semibold, tabular, with its unit in `subhead` `inkSecondary`) over its label (`footnote` `inkSecondary`): Calories, Protein, Fiber. Under it, a `Disclosure`. Open, it shows a `NutrientGrid` of carbs, fat, sugar and sodium.
- "Delete meal" is a destructive text button at the bottom, behind a confirmation.

### Settings (`src/app/settings.tsx`)

Grouped-list style on both platforms: inset rounded sections on iOS, flat sections with headers on Android.

- **Daily targets:** Calories, Protein and Fiber as numeric fields with units. Below them, a "More targets" row with a chevron reveals Carbs and Fat fields (closed at first). Fiber defaults to 30 g.
- **Data:** "Erase all meals", destructive, behind a confirmation.

### Web (installable, phone browsers first)

Most beta testers open wiat from a WhatsApp or Instagram link, so the web build has to feel like the app.

- **Home Screen card** (`src/components/today/InstallBanner.tsx`): appears on Today, below the meals, once at least one meal is logged. It has a persimmon icon, "Add wiat to your Home Screen" in `subhead` semibold, and one `footnote` line. On Android Chrome it shows a secondary "Add to Home Screen" button that opens the browser's own install dialog. On iPhone it says "Tap Share, then Add to Home Screen." A small ✕ dismisses it for good. It never shows when wiat is already installed or the browser can't install it.
- **Keyboard:** the composer and Review's "Add to" bar sit directly above the on-screen keyboard. Android Chrome resizes the page (`interactive-widget=resizes-content`); on iOS, `public/index.html` sizes the app to the visible area.
- **Icon:** the calorie ring (persimmon arc on a pale track, ground `#F5F4F0`), in `public/icons/`.
- **Storage:** meals live in the browser. If storage fills up, the oldest photo thumbnails are dropped first; meals and numbers are never dropped.

### Beta feedback and waitlist

- **Flag meal** (`src/components/entry/FlagMeal.tsx`): on a meal's screen, above "Delete meal", a plain "Estimate off? Flag meal" button with a flag icon. It opens a card: "What's off?" in `headline`, four pill chips (Wrong portion, Missing item, Calories too high, Calories too low; the chosen one is ink with white text), an optional one-line note, the footnote "Sends this meal's foods and your note to the wiat team, never the photo.", then Send (primary, enabled once a reason is chosen) and Cancel. After sending, the button is replaced by "Flagged. Thanks, this helps wiat get Indian meals right." A meal is flagged once (`Entry.flaggedAt`).
- **Waitlist card** (`src/components/today/WaitlistCard.tsx`, web only): on Today from the third logged meal, never at the same time as the Home Screen card. "Using wiat daily?" with a ✕, then by platform: "Drop your Play Store Gmail to get the native Android app first." (Android), "Leave your email to get the iPhone app first." (iPhone) or "…the native app first." (other). An email field, a caption "Only used to invite you to the beta." and a secondary Join button. Joined, it reads "You're on the list. We'll email you when the native app is ready to test." Joined or dismissed, it doesn't come back.
