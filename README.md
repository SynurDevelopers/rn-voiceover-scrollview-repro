# PantryList — VoiceOver "Page X of Y" ScrollView / FlashList Reproducer

Minimal Expo SDK 57 / React Native `0.86.3` demo app created to isolate and reproduce [react/react-native#60838](https://github.com/react/react-native/issues/60838): VoiceOver announcing `"Page X of Y"` (such as `"Page 1 of 1"`, `"Page 1 of 2"`, or `"Page 2 of 3"`) roughly 1 second after switching navigation stacks back to an already-mounted scrollable list screen on iOS 27.

See [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) for full issue context and [DESIGN_NOTES.md](./DESIGN_NOTES.md) for the light UI direction.

> **Verification status:** Physical iOS 27 VoiceOver reproduction in this standalone demo build (every engine, length and keyboard-wrapper combination) is currently **unverified** and awaiting device testing.

## Stack

- **Expo SDK:** `~57.0.31` (Expo Router `~57.0.32`, `expo-dev-client`)
- **React Native:** `0.86.3` (New Architecture / Fabric)
- **List Engine Toggle:** `@shopify/flash-list` `2.0.2` (default on Groceries) and plain React Native `ScrollView`, mounting strictly one vertical scroll container at a time
- The root native stack hosts the tabs, Shopping History and Receipt. Both full-screen routes sit above the tab navigator. The Expo Router JS tabs (`lazy: false`) keep two independent stacks mounted in memory.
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

### Leave the tabs and return

1. With VoiceOver enabled, scroll down in **Settings** and open **Shopping History** under **Purchases**. The tab bar disappears.
2. Scroll to the bottom and open **Market Square, 1 December**. The receipt has 14 lines. For a short receipt, try **Corner Bakery, 3 December**.
3. Use the native Back button to return to History. Leave the phone untouched for 10 seconds. Repeat Back and the pause to return to Settings. The tab bar should reappear only on Settings.
4. Compare the recording with `nav root-stack` transitions, focus events and any `scrollStatusQuery` or `scrollGeometry` events for `receipt-scroll-view`, `shopping-history-scroll-view` and `settings-scroll-view`. Record the two returns separately.

These routes use plain React Native scroll views with fixed sample purchases. The Groceries engine and length settings only affect the live grocery list.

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
- **Source:** a local Expo module in [`modules/voiceover-logger`](./modules/voiceover-logger) observes `UIAccessibility.elementFocusedNotification`, `announcementDidFinishNotification` and `voiceOverStatusDidChangeNotification`, and probes every React Native scroll view (see [Scroll Status Probe](#scroll-status-probe)). [`src/debug/voiceOverLog.ts`](./src/debug/voiceOverLog.ts) formats them and adds tab, stack, list-engine and keyboard-wrapper setting events.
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

### Scroll Status Probe

VoiceOver's `"Page X of Y"` is UIKit's default scroll status. UIKit gets it by asking the scroll view's delegate for `accessibilityScrollStatusForScrollView:` (`UIScrollViewAccessibilityDelegate`) and, when the delegate gives no text, working out the page itself. The probe records every time UIKit asks, and which scroll view it asked, so a `"Page X of Y"` on the Caption Panel can be tied to one scroll view and one call path.

How it attaches (development builds only, like the rest of the logger):

- [`VOLScrollViewWindowHook.m`](./modules/voiceover-logger/ios/VOLScrollViewWindowHook.m) hooks `-didMoveToWindow` on `RCTEnhancedScrollView` (the `UIScrollView` inside every Fabric `ScrollView`, and so inside FlashList). It looks the class up by name and imports no React Native header. The original `didMoveToWindow` always runs first.
- The first time a scroll view enters a window, [`ScrollStatusProbe.swift`](./modules/voiceover-logger/ios/ScrollStatusProbe.swift) is attached to it and lives as long as the scroll view. The probe becomes the scroll view's `delegate`, but only if nothing else already is. `RCTEnhancedScrollView`'s `setDelegate:` also adds it to `delegateSplitter`, so React Native's own scroll delegates keep working.
- Why `delegate` and not just `delegateSplitter addDelegate:`: UIKit reads the scroll status delegate through `-delegate`, and `RCTEnhancedScrollView` answers that with its public delegate only, which React Native leaves `nil`. A delegate added only to the splitter is never asked.
- The probe answers `nil`, and UIKit then speaks its default `"Page X of Y"`, as it does with no delegate. Evidence: in the iOS 26.4 simulator runtime, `-[UIScrollViewAccessibility _accessibilityScrollStatus]` uses the delegate's string only when its `length` is non-zero, and otherwise computes the page. **This has not been checked on iOS 27.** Do one A/B run with the probe and one without on the device, and if the wording or timing differs, report it rather than trusting the probe.
- The probe answers no other delegate method.

Lines it adds:

```text
[VO 81200.4ms] scrollProbe hook=RCTEnhancedScrollView installed=true
[VO 81870.2ms] scrollView attach id=groceries-flash-list idDepth=1 probe=on inWindow=true hidden=false vc=RNSScreen vcVisible=true offset=(0,-91.3) size=375x1240.5 bounds=(0,-91.3 375x667) inset=t0,l0,b0,r0 adjusted=t91.3,l0,b34,r0 adjust=automatic
[VO 81871.3ms] scrollGeometry id=groceries-flash-list idDepth=1 changed=contentInset offset=(0,-91.3) size=375x1240.5 bounds=(0,-91.3 375x667) inset=t0,l0,b0,r0 adjusted=t91.3,l0,b34,r0 adjust=automatic
[VO 82811.9ms] scrollStatusQuery id=groceries-flash-list idDepth=1 inWindow=true hidden=false vc=RNSScreen vcVisible=true focusInside=false offset=(0,-91.3) size=375x1240.5 bounds=(0,-91.3 375x667) inset=t0,l0,b0,r0 adjusted=t91.3,l0,b34,r0 adjust=automatic
    3   UIKit   0x00000001a0c1d1e0 -[UIScrollViewAccessibility _accessibilityDelegateScrollStatus] + 120
    4   UIKit   0x00000001a0c1d348 -[UIScrollViewAccessibility _accessibilityScrollStatus] + 84
```

These lines are illustrative, not a recorded result. Frame text comes from `Thread.callStackSymbols`; system frames can show as `<redacted>`, and the library name and address still say where the call came from.

| Line | Meaning |
| --- | --- |
| `scrollProbe hook=… installed=<bool>` | Printed once when logging starts. `installed=false` means the hook class was not found, and no other probe line will appear. |
| `scrollStatusQuery` | UIKit asked this scroll view what to say as its scroll status. This is the moment the `"Page X of Y"` text is chosen. The indented lines under it are the next 8 callers after the probe, so they show which UIKit path asked. |
| `scrollView attach` / `detach` | The scroll view entered or left a window. `probe=off` means another object was already its `delegate`; UIKit asks that object instead, so this scroll view will log no `scrollStatusQuery`. |
| `scrollGeometry changed=…` | `contentOffset`, `contentSize`, `bounds` or `contentInset` changed (observed with KVO). At most one line per scroll view per screen frame, so a scroll prints one line per frame, not one per change. |

Fields on these lines:

| Field | Meaning |
| --- | --- |
| `id`, `nativeID`, `idDepth` | The `testID` and `nativeID` of the nearest view, starting at the scroll view and walking up, that has either; `idDepth` is how many superviews up it is (`1` is the `ScrollView` component itself). `id=-` with no `idDepth` means nothing up the chain has either. |
| `inWindow`, `hidden`, `vc`, `vcVisible` | As on focus lines: whether the scroll view is still on screen, and whether the view controller that owns it is visible. A query with `inWindow=false` or `vcVisible=false` was asked of a list the user has left. |
| `focusInside` | Whether the element VoiceOver has focused is inside this scroll view. |
| `offset`, `size`, `bounds` | `contentOffset`, `contentSize` and `bounds`, in points. UIKit works out the page from these. |
| `inset`, `adjusted` | `contentInset` and `adjustedContentInset` as top, left, bottom, right. `adjusted` includes the safe area and bars that `adjust` adds. |
| `adjust` | `contentInsetAdjustmentBehavior`: `automatic`, `scrollableAxes`, `never` or `always`. |

`scrollView` and `scrollGeometry` lines appear only while VoiceOver is running. `scrollStatusQuery` lines always appear, but UIKit only asks when an assistive technology needs the text.

**Protocol (one run per matrix cell):**

1. Start Metro (`npx expo start --dev-client`), open the app, and check the log shows `scrollProbe … installed=true`.
2. Turn on VoiceOver and the **Caption Panel** (Settings → Accessibility → VoiceOver → Caption Panel), which shows on screen what VoiceOver says.
3. Start a screen recording (Control Center), so the Caption Panel text and its timing are saved.
4. Run the [Steps to Test](#steps-to-test) for the cell: leave Groceries for Settings, then come back without scrolling, and wait 2 seconds.
5. Stop the recording. In the Metro log, find the `nav tabs focus route=(groceries)` line, then the first `scrollStatusQuery` about 1 second after it.
6. Note for the cell: whether the Caption Panel showed `"Page X of Y"` and which page numbers; the queried scroll view's `id`, `inWindow`, `vcVisible` and `focusInside`; its `offset`, `size`, `bounds` and `adjusted`; any `scrollView attach` or `scrollGeometry` lines for that scroll view between the tab focus and the query; and the top caller frames.

Reading the two together: a `"Page X of Y"` on the Caption Panel with a `scrollStatusQuery` just before it names the scroll view UIKit spoke for. Check that the page numbers match its `offset`, `size` and `bounds`. A `scrollGeometry` line (often `contentInset` or `bounds` after an attach) shortly before the query points at a geometry change that made UIKit re-announce. A query with `inWindow=false` or `vcVisible=false` means UIKit asked a list that is no longer on screen. A query with no `"Page X of Y"` on the Caption Panel means UIKit asked but VoiceOver did not speak, so the query alone is not the bug.

**Copying the probe into another app:** take `VOLScrollViewWindowHook.{h,m}`, `ScrollStatusProbe.swift`, `GeometryChangeBatcher.swift`, `ScrollViewProbes.swift`, `ScrollViewSnapshot.swift`, `ViewHierarchyInspector.swift` and `RecordGeometry.swift`, provide `monotonicNowMs()`, call `ScrollViewProbes.shared.install()` once at startup under `#if DEBUG` (before the first scroll view mounts), and pass `setRecordSink` a closure that logs each record. After adding the files, run `pod install` so CocoaPods picks up the Objective-C sources.

### Focus-Restore Lines

With **Focus-Restore Placeholder (200ms)** on (Settings), every return to Groceries or Settings prints one line per step of the flow, and the native hook confirms when React Native actually posts the focus to UIKit.

```text
[VO 90000.0ms] focusRestore screen=groceries phase=waiting
[VO 90016.4ms] focusRestore screen=groceries phase=placeholderMount trigger=tab cause=tabs/tabPress/(groceries) causeAge=18.4ms
[VO 90200.3ms] focusRestore screen=groceries phase=timerFired
[VO 90200.5ms] focusRestore screen=groceries phase=targetResolved tag=412
[VO 90200.9ms] focusRestore screen=groceries phase=sendFocus
[VO 90201.6ms] a11yEventPost tag=412 type=focus posts=LayoutChanged view=RCTViewComponentView id=item-row-milk label="Milk, 2 cartons" inWindow=true hidden=false vc=RNSScreen vcVisible=true scrollView=RCTEnhancedScrollView scrollViewId=groceries-flash-list scrollViewIdDepth=1
[VO 90216.7ms] focusRestore screen=groceries phase=placeholderUnmount
```

These lines are illustrative, not a recorded result.

| Line | Meaning |
| --- | --- |
| `phase=waiting` | The screen gained focus and asked for the placeholder. |
| `phase=placeholderMount` | The empty-label placeholder is mounted. `trigger` is `tab` (last cause was a tab press), `stackReturn` (a stack `beforeRemove`, or `transitionStart` with `closing=true`) or `unknown` (no cause, or the cause is older than 1500 ms); `cause` is that navigator, event and route, and `causeAge` how long before the mount it happened. |
| `phase=timerFired` / `targetResolved` / `sendFocus` | The 200 ms timer fired, the first row's ref resolved to a native tag (`tag=null`: no row, so no focus is sent), and `AccessibilityInfo.sendAccessibilityEvent(row, 'focus')` returned. |
| `phase=placeholderUnmount` | The placeholder left the screen. |
| `phase=cancelled` | The screen lost focus before the timer fired; no focus is sent. |
| `a11yEventPost` | React Native posted the event on the main thread: `-[RCTMountingManager synchronouslyDispatchAccessbilityEventOnUIThread:eventType:]` (`RCTMountingManager.mm`, 0.86.3) calls `UIAccessibilityPostNotification(UIAccessibilityLayoutChangedNotification, view)` for `focus`. `tag` matches `targetResolved`; `view` is the view it passed (`view=nil` means no view had that tag, and UIKit got a nil argument); `scrollView`/`scrollViewId` name the nearest enclosing `UIScrollView` and its `testID`. |
| `a11yEventHook … installed=<bool>` | Printed once when logging starts; `installed=false` means the method was not found and no `a11yEventPost` line will appear. |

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
