# PantryList — VoiceOver "Page X of Y" ScrollView / FlashList Reproducer

Minimal Expo SDK 57 / React Native `0.86.3` demo app created to isolate and reproduce [react/react-native#60838](https://github.com/react/react-native/issues/60838): VoiceOver announcing `"Page X of Y"` (such as `"Page 1 of 1"`, `"Page 1 of 2"`, or `"Page 2 of 3"`) roughly 1 second after switching navigation stacks back to an already-mounted scrollable list screen on iOS 27.

See [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) for full issue context and [DESIGN_NOTES.md](./DESIGN_NOTES.md) for the light UI direction.

> **Verification status:** Physical iOS 27 VoiceOver reproduction in this standalone demo build (every engine, length and keyboard-wrapper combination) is currently **unverified** and awaiting device testing.

## Stack

- **Expo SDK:** `~57.0.31` (Expo Router `~57.0.32`, `expo-dev-client`)
- **React Native:** `0.86.3` (New Architecture / Fabric)
- **List Engine Toggle:** `@shopify/flash-list` `2.0.2` (default on Groceries) and plain React Native `ScrollView`, mounting strictly one vertical scroll container at a time
- **Navigation:** Expo Router JS `<Tabs>` (`lazy: false`) hosting two independent nested `<Stack>` navigators kept mounted in memory:
  - **Groceries Stack (`(groceries)`):** Grocery List (`FlashList` default / `ScrollView` toggle) -> Item Details (`ScrollView`, `item/[id]`, titled with the item name) -> Shopping Notes (`ScrollView`, `item/[id]/notes`)
  - **Settings Stack (`(settings)`):** Settings (`ScrollView`) -> VoiceOver Repro Guide (`ScrollView`, `repro-guide`) -> Pinned Environment (`ScrollView`, `environment`)
- **`react-native-screens`:** `~4.26.0`
- **`react-native-keyboard-controller`:** `1.22.0` (`KeyboardProvider` at root)
- **`react-native-external-keyboard`:** `0.6.7` (hardware keyboard focus; on by default, switchable in Settings, see [Keyboard Focus Wrappers](#keyboard-focus-wrappers))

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

## Isolation Matrix (#60838): engine × length × keyboard wrappers

Three switches cover all eight combinations in one build:

- **List engine** (`FlashList` / `ScrollView`) and **List length** (`Full (18)` / `Short (4)`) on the **Groceries** tab.
- **Keyboard Focus Wrappers** (on / off) under **Settings → List Preferences**. The Groceries header shows the current value (`Keyboard focus wrappers: On`).

| Engine + length | Scroll container | Content height | Wrappers **On** *(default)* | Wrappers **Off** |
| --- | --- | --- | --- | --- |
| **FlashList + Full (18)** *(default)* | `@shopify/flash-list` `2.0.2` | Multi-page scrollable | not yet tested | not yet tested |
| **FlashList + Short (4)** | `@shopify/flash-list` `2.0.2` | Single-page non-scrollable | not yet tested | not yet tested |
| **ScrollView + Full (18)** | React Native `ScrollView` | Multi-page scrollable | not yet tested | not yet tested |
| **ScrollView + Short (4)** | React Native `ScrollView` | Single-page non-scrollable | not yet tested | not yet tested |

Replace each `not yet tested` with what VoiceOver did (for example "Page 1 of 1 after ~1 s" or "stale back button, `kbWrapper=none`") once a device run has been done.

### Steps to Test

1. Install and launch the dev client on a physical iPhone SE (3rd generation) running **iOS 27.2.1**.
2. Turn on **VoiceOver** in iOS Settings → Accessibility → VoiceOver (optionally enable **Caption Panel**).
3. In **Settings**, set **Keyboard Focus Wrappers** on or off. On the **Groceries** tab (Stack A), pick an engine (**FlashList** or **ScrollView**) and a length (**Full (18)** or **Short (4)**).
4. Tap the **Settings** tab (Stack B) while the Groceries stack stays mounted in memory. Optionally push **VoiceOver Repro Guide** and pop back.
5. Tap the **Groceries** tab (Stack A) to return **without scrolling**.
6. Wait **1–2 seconds** after VoiceOver focus lands on the screen and record whether `"Page X of Y"` is announced, and whether VoiceOver reads an element from the screen you left (such as `"Settings, Back"`). Repeat for all eight cells.

### Deep Navigation Paths

Each stack is three levels deep, and every level has its own header title, so each back button names the level below it (back from Shopping Notes reads the item name, back from Pinned Environment reads the guide).

- **Groceries:** list -> item (for example **Hass Avocados**) -> **Shopping Notes**, then pop back one level at a time.
- **Settings:** Settings -> **VoiceOver Repro Guide** -> **Pinned Environment**, then pop back one level at a time.
- **Changing stacks from a deep screen:** on Shopping Notes tap **Jump to Settings tab**; on Pinned Environment tap **Jump to Groceries tab**. The buttons switch tabs by route name, so the stack you leave stays three levels deep underneath.

## Keyboard Focus Wrappers

Apps that support hardware keyboards often wrap their controls in [`react-native-external-keyboard`](https://github.com/ArturKalach/react-native-external-keyboard) `0.6.7`. This demo does the same, behind one setting, so a stale-focus result can be tied to the library or ruled out.

The **Keyboard Focus Wrappers** switch (Settings → List Preferences) defaults to **on** and goes back to on with **Reset Demo Groceries**. The adapter in [`src/components/focusable`](./src/components/focusable) reads it and renders:

| Adapter component | Wrappers on (library 0.6.7 export → iOS view) | Wrappers off |
| --- | --- | --- |
| `FocusablePressable` | `Pressable` (`withKeyboardFocus(Pressable)`) inside `ExternalKeyboardView` → `RNCEKVExternalKeyboardView` | React Native `Pressable` |
| `FocusableTextInput` | `KeyboardExtendedInput` inside `TextInputFocusWrapper` → `RNCEKVTextInputFocusWrapper` | React Native `TextInput` |
| `FocusGroup` | `KeyboardFocusGroup` → `RNCEKVKeyboardFocusGroup` | React Native `View` |

- **Wrapped:** grocery rows (checkbox and detail), the engine and length radios, category filter pills, quick-add input and button, link rows in Settings and the Repro Guide, the item detail buttons (including the Shopping Notes row), the Shopping Notes input, the Repro Guide back button and the jump-to-tab buttons. Each screen's scroll container sits inside a `FocusGroup`.
- **Not wrapped:** the native `Switch` in switch rows, the tab bar and the navigation header (React Navigation owns them).
- **Same in both modes:** role, label, hint, state, value and `testID` reach the same React Native `Pressable` or `TextInput`; Jest checks this. Where a control needs a layout style on its outer element (`flex: 1`), off mode puts it on a layout-only `View`, which Fabric flattens away.
- **Not removed by off:** the library stays linked in every build. Its Objective-C categories swizzle `UIViewController` `viewDidAppear:` and `preferredFocusEnvironments`, and give `RCTEnhancedScrollView` a `preferredFocusEnvironments` and `allowsKeyboardScrolling = YES`, whatever the switch says. A baseline with no library code at all needs a build without the package.
- **Wrapped scroll containers:** with wrappers on, a `RNCEKVKeyboardFocusGroup` sits between each screen and its scroll container; with wrappers off, the `View` in its place is flattened. A wrappers-only result can come from that group as well as from the control wrappers; the `kbWrapper` field on the focus line says which.

## VoiceOver Logs

Development builds log what VoiceOver focuses and announces, and when, next to the navigation events that cause it. Nothing is drawn on screen, because anything visible would itself be read by VoiceOver. Release builds and Jest log nothing.

- **Where:** the Metro console (`npx expo start --dev-client`), and Console.app with the phone selected, filtered by subsystem `dev.synur.voiceoverscrollviewrepro` and category `VoiceOver` (native records only, as JSON, so they show up without Metro).
- **Source:** a local Expo module in [`modules/voiceover-logger`](./modules/voiceover-logger) observes `UIAccessibility.elementFocusedNotification`, `announcementDidFinishNotification` and `voiceOverStatusDidChangeNotification`. [`src/debug/voiceOverLog.ts`](./src/debug/voiceOverLog.ts) formats them and adds tab, stack, list-engine and keyboard-wrapper setting events.
- **Clock:** every line starts with `[VO <ms>]` from one monotonic clock (`CACurrentMediaTime`), so native and JavaScript lines can be compared directly.

Illustrative lines (made up to show the format, not a recorded result) after popping VoiceOver Repro Guide back to Settings with wrappers on. Timestamps and UIKit class names will differ on your device:

```text
[VO 81234.5ms] nav settings-stack beforeRemove route=repro-guide wrappers=on
[VO 81236.1ms] nav settings-stack transitionStart route=repro-guide closing=true wrappers=on
[VO 81802.7ms] focus label="Settings" traits=button class=_UIButtonBarButton frame=(8,47 97x44) inWindow=false hidden=false alpha=1.00 vc=RNSScreen vcVisible=false kbWrapper=none by=VoiceOver
[VO 81870.2ms] nav settings-stack transitionEnd route=index closing=false wrappers=on
[VO 82811.9ms] focus label="Settings" traits=header class=UIAccessibilityElement view=_UINavigationBarTitleControl frame=(140,52 95x22) inWindow=true hidden=false alpha=1.00 vc=RNSNavigationController vcVisible=true kbWrapper=none by=VoiceOver
[VO 83920.4ms] focus label="VoiceOver Repro Guide, Issue #60838" hint="Step-by-step protocol for react/react-native#60838" id=link-repro-guide traits=button class=RCTViewComponentView frame=(16,180 343x72) inWindow=true hidden=false alpha=1.00 vc=RNSScreen vcVisible=true kbWrapper=RNCEKVExternalKeyboardView by=VoiceOver
```

Reading a focus line:

| Field | Meaning |
| --- | --- |
| `label`, `value`, `hint`, `id` | The focused element's accessibility label, value and hint, and its `accessibilityIdentifier` (the React Native `testID`). |
| `traits` | Decoded `UIAccessibilityTraits`; unnamed bits are shown as hex. |
| `class` / `view` | The element's class, and the class of the `UIView` that owns it when the element is not a view itself. `view=none` means no owning view was found. |
| `frame` | The element's `accessibilityFrame` in screen points: where VoiceOver draws the focus ring. |
| `inWindow` | Whether the owning view is still attached to a window. **`inWindow=false` means VoiceOver focused a view that has already left the screen**, such as the popped screen's back button: the empty focus ring sits where that view used to be. |
| `hidden`, `alpha` | Whether the view or any ancestor is hidden, and the product of the ancestors' alpha values. |
| `vc`, `vcVisible` | The nearest view controller that owns the view, and whether it is still in a window and not being popped or dismissed. |
| `kbWrapper` | The nearest `react-native-external-keyboard` view (class name starting `RNCEKV`) among the owning view and its superviews: `RNCEKVExternalKeyboardView`, `RNCEKVTextInputFocusWrapper` or `RNCEKVKeyboardFocusGroup`. `none` means the focused view is not inside any library view. |
| `by` | The assistive technology that moved focus. |

Other lines: `announce "<text>" success=<bool>` (an announcement finished), `voiceOver running=<bool>` and `screenReader enabled=<bool>` (VoiceOver switched on or off), `nav <navigator> <event> route=<name> [closing=<bool>] wrappers=<on|off>` (tab `tabPress`/`focus`/`blur` and stack `transitionStart`/`transitionEnd`/`focus`/`blur`/`beforeRemove`, with the Keyboard Focus Wrappers setting at that moment), `listEngine <flashlist|scrollview> <mount|unmount>`, and `setting keyboardFocusWrappers=<on|off>` (the switch was changed, or Reset Demo Groceries set it back to on).

### Interpreting Outcomes

- **Reproduces on both FlashList and ScrollView:** Points to React Native `ScrollView` / Fabric (`RCTEnhancedScrollView`), `react-native-screens`, Expo Router, or iOS 27 UIKit rather than FlashList.
- **Reproduces on FlashList only:** Isolates a FlashList v2-specific trigger (such as its default `maintainVisibleContentPosition` or `<ScrollAnchor>`).
- **Reproduces on Full (18) only:** Ties the trigger to scrollable multi-page content rather than single-page containers.
- **Reproduces on neither:** Points to a condition outside this minimal two-stack topology.

Keyboard wrappers, for stale focus (VoiceOver reading an element of the screen you left) and for `"Page X of Y"`:

- **Stale focus only with wrappers on:** points at `react-native-external-keyboard` `0.6.7`. Check `kbWrapper` on the stale focus line: a `RNCEKV…` class names the library view VoiceOver focused, and `kbWrapper=none` points at the library's effect on surrounding views (such as the focus group around the scroll container).
- **Stale focus with wrappers both on and off:** points at the screens (`react-native-screens`, Expo Router) or iOS 27 UIKit, not the library's views. The library's always-on swizzles (see [Keyboard Focus Wrappers](#keyboard-focus-wrappers)) are the one part this toggle cannot rule out.
- **Stale focus with neither:** the owner's app differs from this demo in some other way; add the next difference as a new switch.

### Known Engine Default Differences

Both containers share identical `contentInsetAdjustmentBehavior="automatic"`, `keyboardShouldPersistTaps="handled"`, `style`, and `contentContainerStyle` props. However, `@shopify/flash-list@2.0.2` enables `maintainVisibleContentPosition` (`minIndexForVisible: 0`) by default on vertical lists and mounts an invisible `<ScrollAnchor>` (`position: "absolute", height: 0, top: 1000000`) inside its internal `Animated.ScrollView` (`CompatScrollView`). Those defaults are intentionally left untouched so FlashList mode faithfully reflects real-world behavior.

### Expected vs. Reported Behavior (Upstream #60838)

- **Expected:** No scroll status announcement when switching back without scrolling; three-finger scrolling on **Full (18)** still announces `"Page X of Y"`.
- **Reported on iOS 27 (unverified in this demo):** VoiceOver announces `"Page X of Y"` (e.g., `"Page 1 of 1"`, `"Page 1 of 2"`, or `"Page 2 of 3"`) ~1 second after focus lands, interrupting the focused item's announcement.
