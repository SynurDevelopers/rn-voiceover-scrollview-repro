# PantryList — VoiceOver "Page X of Y" ScrollView / FlashList Reproducer

Minimal Expo SDK 57 / React Native `0.86.3` demo app created to isolate and reproduce [react/react-native#60838](https://github.com/react/react-native/issues/60838): VoiceOver announcing `"Page X of Y"` (such as `"Page 1 of 1"`, `"Page 1 of 2"`, or `"Page 2 of 3"`) roughly 1 second after switching navigation stacks back to an already-mounted scrollable list screen on iOS 27.

See [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) for full issue context and [DESIGN_NOTES.md](./DESIGN_NOTES.md) for the light UI direction.

> **Verification status:** Physical iOS 27 VoiceOver reproduction in this standalone demo build (for both FlashList and ScrollView modes) is currently **unverified** and awaiting device testing.

## Stack

- **Expo SDK:** `~57.0.31` (Expo Router `~57.0.32`, `expo-dev-client`)
- **React Native:** `0.86.3` (New Architecture / Fabric)
- **List Engine Toggle:** `@shopify/flash-list` `2.0.2` (default on Groceries) and plain React Native `ScrollView`, mounting strictly one vertical scroll container at a time
- **Navigation:** Expo Router JS `<Tabs>` (`lazy: false`) hosting two independent nested `<Stack>` navigators kept mounted in memory:
  - **Groceries Stack (`(groceries)`):** Grocery List (`FlashList` default / `ScrollView` toggle) -> Item Details (`ScrollView`, `item/[id]`)
  - **Settings Stack (`(settings)`):** Settings (`ScrollView`) -> VoiceOver Repro Guide (`ScrollView`, `repro-guide`)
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

## 2x2 Isolation Matrix (#60838)

Use the in-screen **List engine** (`FlashList` / `ScrollView`) and **List length** (`Full (18)` / `Short (4)`) toggles on the **Groceries** tab to test all four combinations in one build:

| Combination | Scroll Container | Content Height | Purpose |
| --- | --- | --- | --- |
| **FlashList + Full (18)** *(default)* | `@shopify/flash-list` `2.0.2` | Multi-page scrollable | Mirrors real-world FlashList v2 setup |
| **FlashList + Short (4)** | `@shopify/flash-list` `2.0.2` | Single-page non-scrollable | Tests `"Page 1 of 1"` on FlashList |
| **ScrollView + Full (18)** | React Native `ScrollView` | Multi-page scrollable | Plain `ScrollView` multi-page baseline |
| **ScrollView + Short (4)** | React Native `ScrollView` | Single-page non-scrollable | Plain `ScrollView` single-page baseline |

### Steps to Test

1. Install and launch the dev client on a physical iPhone SE (3rd generation) running **iOS 27.2.1**.
2. Turn on **VoiceOver** in iOS Settings → Accessibility → VoiceOver (optionally enable **Caption Panel**).
3. On the **Groceries** tab (Stack A), pick one cell of the 2x2 matrix (**FlashList** or **ScrollView**, **Full (18)** or **Short (4)**).
4. Tap the **Settings** tab (Stack B) while the Groceries stack stays mounted in memory. Optionally push **VoiceOver Repro Guide** and pop back.
5. Tap the **Groceries** tab (Stack A) to return **without scrolling**.
6. Wait **1–2 seconds** after VoiceOver focus lands on the screen and record whether `"Page X of Y"` is announced. Repeat for all four cells.

### Interpreting Outcomes

- **Reproduces on both FlashList and ScrollView:** Points to React Native `ScrollView` / Fabric (`RCTEnhancedScrollView`), `react-native-screens`, Expo Router, or iOS 27 UIKit rather than FlashList.
- **Reproduces on FlashList only:** Isolates a FlashList v2-specific trigger (such as its default `maintainVisibleContentPosition` or `<ScrollAnchor>`).
- **Reproduces on Full (18) only:** Ties the trigger to scrollable multi-page content rather than single-page containers.
- **Reproduces on neither:** Points to a condition outside this minimal two-stack topology.

### Known Engine Default Differences

Both containers share identical `contentInsetAdjustmentBehavior="automatic"`, `keyboardShouldPersistTaps="handled"`, `style`, and `contentContainerStyle` props. However, `@shopify/flash-list@2.0.2` enables `maintainVisibleContentPosition` (`minIndexForVisible: 0`) by default on vertical lists and mounts an invisible `<ScrollAnchor>` (`position: "absolute", height: 0, top: 1000000`) inside its internal `Animated.ScrollView` (`CompatScrollView`). Those defaults are intentionally left untouched so FlashList mode faithfully reflects real-world behavior.

### Expected vs. Reported Behavior (Upstream #60838)

- **Expected:** No scroll status announcement when switching back without scrolling; three-finger scrolling on **Full (18)** still announces `"Page X of Y"`.
- **Reported on iOS 27 (unverified in this demo):** VoiceOver announces `"Page X of Y"` (e.g., `"Page 1 of 1"`, `"Page 1 of 2"`, or `"Page 2 of 3"`) ~1 second after focus lands, interrupting the focused item's announcement.
