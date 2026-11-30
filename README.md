# wiat

A food ledger for the gym. Type what you ate or photograph your plate. wiat lists each food with its portion, calories, protein and fiber, and adds the meal to your day. Carbs, fat, sugar and sodium are a tap away under "Show more".

Built with Expo SDK 58 for iOS and Android. The analysis runs on DeepSeek (`deepseek-flash` reads photos).

## Run it

```
npm install
npx expo start
```

Scan the QR code with **Expo Go** on your iPhone or Android phone. In the app, open **Settings** (the gear icon) and paste your DeepSeek API key. You can create one at platform.deepseek.com.

## Docs

- [docs/PLAN.md](docs/PLAN.md): architecture, stack and build pipeline
- [docs/DESIGN.md](docs/DESIGN.md): the design spec every screen follows

## Notes

- The API key is stored on the device: Keychain or Keystore via `expo-secure-store`, and `localStorage` on web. The app calls DeepSeek directly, which is fine for a personal app. Before shipping it to other people, put the call behind a small server so no key lives in the client.
- Photos always go to `deepseek-flash`, the only DeepSeek model that accepts images. `deepseek-v4-pro` is offered for typed meals.
- Store builds: `npx eas-cli@latest build --platform ios|android`.
