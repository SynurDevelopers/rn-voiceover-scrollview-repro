# PantryList — VoiceOver "Page X of Y" ScrollView Reproducer

Minimal Expo SDK 57 / React Native `0.86.3` demo app created to reproduce [react/react-native#60838](https://github.com/react/react-native/issues/60838): VoiceOver announcing `"Page X of Y"` (such as `"Page 1 of 1"`, `"Page 1 of 2"`, or `"Page 2 of 3"`) roughly 1 second after switching navigation stacks back to an already-mounted `ScrollView` screen on iOS 27.

See [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) for full issue context and [DESIGN_NOTES.md](./DESIGN_NOTES.md) for the light UI direction.

## Stack

- **Expo SDK:** `~57.0.31` (Expo Router `~57.0.32`, `expo-dev-client`)
- **React Native:** `0.86.3` (New Architecture / Fabric)
- **Navigation:** Expo Router JS `<Tabs>` (`lazy: false`) hosting two independent nested `<Stack>` navigators kept mounted in memory:
  - **Groceries Stack (`(groceries)`):** Grocery List (`ScrollView`) -> Item Details (`item/[id]`)
  - **Settings Stack (`(settings)`):** Settings (`ScrollView`) -> VoiceOver Repro Guide (`repro-guide`)
- **`react-native-screens`:** `~4.26.0`
- **`react-native-keyboard-controller`:** `1.22.0` (`KeyboardProvider` at root)

## Quick Start

```bash
npm install
npx expo run:ios --device
```

To test on simulator or run checks locally:

```bash
npm run typecheck
npm test
npx expo start --dev-client
```

## Steps to Reproduce (#60838)

1. Install and launch the dev client on a physical iPhone SE (3rd generation) running **iOS 27.2.1**.
2. Turn on **VoiceOver** in iOS Settings → Accessibility → VoiceOver (optionally enable **Caption Panel**).
3. On the **Groceries** tab (Stack A), choose either:
   - **Full (18)** for a multi-page scrollable `ScrollView`, or
   - **Short (4)** for a single-page non-scrollable `ScrollView` (fits within one iPhone SE viewport).
4. Tap the **Settings** tab (Stack B) while the Groceries stack stays mounted in memory. Optionally push **VoiceOver Repro Guide** and pop back.
5. Tap the **Groceries** tab (Stack A) to return **without scrolling**.
6. Wait **1–2 seconds** after VoiceOver focus lands on the screen.

### Expected
- No scroll status announcement when switching back without scrolling.
- Three-finger scrolling on **Full (18)** still announces `"Page X of Y"`.

### Actual (iOS 27)
- VoiceOver announces `"Page X of Y"` (e.g., `"Page 1 of 1"` in Short mode or `"Page 1 of 2"` / `"Page 2 of 3"` in Full mode) ~1 second after focus lands, interrupting the focused item's announcement.
