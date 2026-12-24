# Project Context — VoiceOver "Page X of Y" ScrollView / FlashList Reproducer

> **Privacy & PII note:** This repository is a clean, public, PII-free minimal reproducer for [react/react-native#60838](https://github.com/react/react-native/issues/60838). Do not add private app names, personal names, device UDIDs, or proprietary code.

> **Verification status (iOS 27.2.1 on iPhone SE 3rd gen):** Tested on physical device. Navigation returns reproduce the **~0.75s iOS 27.2 deferred focus interruption** (`736.8 ms` and `738.0 ms` logged, matching Apple's own Settings and Phone apps), while plain mounted `FlashList` and `ScrollView` screens produce **zero** `scrollStatusQuery` calls or unsolicited `"Page X of Y"` announcements on return.

## Upstream Issue

- **GitHub Issue:** [react/react-native#60838](https://github.com/react/react-native/issues/60838) — *iOS 27 VoiceOver delays ~0.75s then abruptly shifts focus after returning to a mounted screen*
- **Current Labels:** `Needs: Attention`, `Needs: Repro`
- **Triage Bot Requirement:** `react-native-bot` flagged `Needs: Repro`; standalone reproducer and screen recording are now linked on `#60838`.

## Problem Summary

On **iOS 27** (observed in the original app on iPhone SE 3rd generation running iOS 27.2.1, build `24B156`), iOS VoiceOver announces a scroll page status — `"Page X of Y"` (such as `"Page 1 of 1"`, `"Page 1 of 2"`, or `"Page 2 of 3"`) — roughly **1 second** after switching navigation stacks back to an already-mounted screen containing a scrollable list.

- This happens even though the user **did not scroll**.
- The unsolicited announcement interrupts whatever element VoiceOver just focused on the returning screen.
- Running identical JavaScript code on **iOS 26.5.2** does not trigger the announcement (native binary and device-model parity between those two runs is not yet confirmed).
- Observed across **both** scrollable (multi-page) and non-scrollable (single-page) list content.
- Observed specifically when **switching across navigation stacks** while the original screen remains mounted in memory, rather than consistently on same-stack push/pop transitions.
- Because the original app renders its list with `@shopify/flash-list` (`2.0.2`), this reproducer includes a live **FlashList / ScrollView** engine toggle (defaulting to **FlashList**) so a single build can isolate whether the trigger is FlashList-specific or general to React Native `ScrollView` / iOS 27.

## Observed Environment (Target Stack for This Demo)

This demo intentionally mirrors the exact stack where the symptom was observed so the issue can be reproduced reliably first (and later upgraded to React Native `0.89.x` / Expo SDK 58+ to verify against React Native's supported window):

| Component | Version / Config |
| --- | --- |
| Device observed | iPhone SE (3rd generation) |
| iOS version (reproduces in original app) | iOS 27.2.1 (build 24B156) |
| iOS version (baseline, no repro) | iOS 26.5.2 |
| Xcode | 27.2 |
| React Native | `0.86.3` |
| Architecture | New Architecture (Fabric) — Old Architecture not tested |
| Expo | `57.0.31` (Expo Router `~57.0.32`, dev client build) |
| `@shopify/flash-list` | `2.0.2` (default on Groceries and Shopping History; toggleable to `ScrollView`) |
| `react-native-screens` | `~4.26.0` |
| `react-native-keyboard-controller` | `1.22.0` |
| `react-native-external-keyboard` | `0.6.7` (toggleable in Settings) |

## Technical Notes & Investigation Findings

Distilled from device testing, native VoiceOver timeline logs, and independent iOS 27.2 vs. iOS 26.4.1 `VoiceOverTouch` (`vot`) / `UIKit.axbundle` binary observations (summarized on [#60838](https://github.com/react/react-native/issues/60838)):

1. **UIKit wording source:** `"Page X of Y"` matches UIKit's default VoiceOver scroll status wording for `UIScrollView`, documented in Apple's [`accessibilityScrollStatus(for:)`](https://developer.apple.com/documentation/uikit/uiscrollviewaccessibilitydelegate/accessibilityscrollstatus(for:)).
2. **Fabric native surface (for context, not confirmed as root cause):** In Fabric, React Native's `ScrollView` is backed by `RCTEnhancedScrollView` (`packages/react-native/React/Fabric/Mounting/ComponentViews/ScrollView/RCTEnhancedScrollView.mm`), which installs an internal delegate splitter (`_delegateSplitter`) as `UIScrollView`'s delegate while returning `_publicDelegate` (`nil` by default) from its public `delegate` getter. Neither `RCTScrollViewComponentView` nor the delegates registered on `_delegateSplitter` currently adopt `UIScrollViewAccessibilityDelegate`.
3. **Verified `@shopify/flash-list@2.0.2` internals & default differences (left untouched):**
   - `FlashList` v2 exports `RecyclerView`, which wraps an `Animated.ScrollView` (`CompatScrollView`, backed by Fabric `RCTEnhancedScrollView` on iOS) inside an outer `<CompatView collapsable={false}>`.
   - On vertical lists, `RecyclerViewManager` enables `maintainVisibleContentPosition` by default (`minIndexForVisible: 0`) and mounts an invisible `<ScrollAnchor>` (`position: "absolute", height: 0, top: 1000000`) inside `CompatScrollView`.
   - This demo intentionally leaves FlashList's default `maintainVisibleContentPosition` behavior untouched while matching all explicit scroll props (`contentInsetAdjustmentBehavior="automatic"`, `keyboardShouldPersistTaps="handled"`, `style`, `contentContainerStyle`) between `FlashList` and `ScrollView`.
4. **Why earlier workaround ideas were dropped:**
   - Overriding `-delegate` to dynamically return `self` risks breaking KVO and delegate save/restore.
   - Suppressing announcements only when content fits inside the viewport does **not** fix multi-page `"Page 1 of 2"` / `"Page 2 of 3"` announcements.
   - Unconditionally returning `@""` would wrongly mute legitimate three-finger scroll announcements.
5. **Open layer-isolation questions:** Because the bug was observed inside an Expo Router + `react-native-screens` + `@shopify/flash-list` app, the ~1-second post-navigation trigger could live in UIKit (iOS 27), React Native (`RCTEnhancedScrollView`), `@shopify/flash-list`, `react-native-screens`, or Expo Router.

## Demo App Design & Navigation Topology

To keep the reproducer minimal yet realistic and easy to test on a physical iPhone SE running iOS 27:

- **App theme:** Minimal **Grocery List** app with realistic demo data and a lightweight **Settings** screen.
- **Navigation topology:** Root native `<Stack>` hosting Expo Router JS `<Tabs>` (`lazy: false`, keeping two independent three-level `<Stack>` navigators mounted in memory) plus two full-screen routes above the tabs:
  1. **Groceries Stack (`(groceries)`):**
     - `index` — Grocery List with a live **Engine** toggle (`FlashList` default / `ScrollView`, mounting strictly one vertical scroll container at a time), **Length** toggle (**Full (18)** vs. **Short (4)**), and a button to push **Shopping History** above the tabs.
     - `item/[id]` — Pushed Item Detail screen (`ScrollView`, titled with the item name).
     - `item/[id]/notes` — Pushed Shopping Notes screen (`ScrollView`) with a **Jump to Settings tab** button.
  2. **Settings Stack (`(settings)`):**
     - `index` — Settings screen (`ScrollView`) with six List Preferences switches (**Show Checked Items**, **Group by Aisle**, **Short List Mode**, **Keyboard Focus Wrappers**, **Non-Focusable Header (List First)**, and **Focus-Restore Placeholder (200ms)**), **Shopping History** link, **VoiceOver Repro Guide** link, and **Reset Demo Groceries**.
     - `repro-guide` — Pushed protocol, isolation matrix, and verified iOS 27.2.1 device status (`ScrollView`).
     - `environment` — Pushed Pinned Environment screen (`ScrollView`) with a **Jump to Groceries tab** button.
  3. **Full-Screen Root Stack Routes (above `(tabs)`):**
     - `shopping-history` — Full-screen Shopping History list (`FlashList` in FlashList mode, `ScrollView` in ScrollView mode).
     - `receipt/[id]` — Full-screen Receipt detail (`ScrollView`).

## Isolation Matrix & Outcome Interpretation

Each cell below runs twice: **Keyboard Focus Wrappers** on (default; controls wrapped in `react-native-external-keyboard` `0.6.7`, as in the original app) and off (plain `Pressable` / `TextInput`). See README → Keyboard Focus Wrappers for the **Non-Focusable Header (List First)** and **Focus-Restore Placeholder (200ms)** defaults and recorded iOS 27.2.1 results.

| Cell | Container | Content Height |
| --- | --- | --- |
| **FlashList + Full (18)** *(default)* | `@shopify/flash-list` `2.0.2` | Multi-page scrollable |
| **FlashList + Short (4)** | `@shopify/flash-list` `2.0.2` | Single-page non-scrollable |
| **ScrollView + Full (18)** | React Native `ScrollView` | Multi-page scrollable |
| **ScrollView + Short (4)** | React Native `ScrollView` | Single-page non-scrollable |

- **Reproduces on both FlashList & ScrollView:** Points to React Native `ScrollView` / Fabric, `react-native-screens`, Expo Router, or iOS 27 UIKit.
- **Reproduces on FlashList only:** Isolates a FlashList v2-specific trigger (for example, default `maintainVisibleContentPosition` or `<ScrollAnchor>`).
- **Reproduces on Full (18) only:** Ties the trigger to scrollable multi-page content rather than single-page containers.
- **Reproduces on neither:** Points to a condition outside this minimal two-stack topology.
- **Stale focus only with wrappers on:** Points at `react-native-external-keyboard` (the focus line's `kbWrapper` field names the library view).
- **Stale focus with wrappers on and off:** Points at the screens (`react-native-screens`, Expo Router) or iOS 27 UIKit.

## Steps to Reproduce with This App

1. Build and install an iOS development client on an iPhone SE (3rd generation) running iOS 27.2.1 (`npx expo run:ios --device`).
2. Enable **VoiceOver** in iOS Settings → Accessibility → VoiceOver (optionally enable **Caption Panel** to verify the spoken transcript).
3. Open the **Groceries** tab (Stack A) and choose an engine (**FlashList** or **ScrollView**) and a length (**Full (18)** or **Short (4)**); set **Keyboard Focus Wrappers** on or off in Settings.
4. Optionally push an item detail screen (`item/[id]`) and pop back to compare same-stack transitions.
5. Switch to the **Settings** tab (Stack B) while the Groceries stack stays mounted in memory (optionally push **VoiceOver Repro Guide** inside Stack B).
6. Switch back to the **Groceries** tab (Stack A) **without scrolling**.
7. Wait **1 to 2 seconds** after VoiceOver focus lands on the screen and record the result across all eight cells.

### Expected Behaviour
- VoiceOver makes **no** scroll page status announcement when returning without scrolling.
- An intentional three-finger scroll on a multi-page list still announces `"Page 2 of 3"` (or the current page).

### Reported Behaviour (iOS 27.2.1 — Verified Findings)
- **Standalone demo & Apple Settings/Phone:** Roughly 0.75 seconds after returning to a mounted screen (`736.8 ms` and `738.0 ms` measured in native timeline logs; screen recording attached on [#60838](https://github.com/react/react-native/issues/60838)), VoiceOver abruptly shifts focus. Independent binary observation of iOS 27.2 vs. iOS 26.4.1 `VoiceOverTouch` (`vot`) correlates this timing with a new `0.75s` screen-change deferral timer (`_armScreenChangeDeferralWithPreviousLabel:` → `_handleUpdateAppFromTimer` / `SCREEN-CHANGE-DEFERRED-MOVE`).
- **Plain mounted `FlashList` / `ScrollView`:** `0` navigation-return `scrollStatusQuery` calls and no unsolicited `"Page X of Y"` announcements (while intentional three-finger scrolling consistently logs `scrollStatusQuery`).
- **Original app collision:** In screens combining scroll layouts with an app-level focus-restore flow (silent full-screen accessible placeholder + `AccessibilityInfo.sendAccessibilityEvent(ref, 'focus')` ~200 ms later), the ~0.75s iOS 27.2 interruption cuts off restored speech and can surface `"Page X of Y"`.

## Follow-up Checklist for `#60838`

- [x] Run the engine × length × keyboard wrappers matrix and non-focusable header layout on physical iPhone SE (iOS 27.2.1) with native VoiceOver timeline and `ScrollStatusProbe` logging.
- [x] Record and attach a PII-free screen recording on `#60838` demonstrating the ~0.75s deferred focus stall and jump.
- [x] Update `#60838` with the iOS 27.2 `VoiceOverTouch` binary analysis and standalone reproducer results.
- [ ] Optional: retest on latest supported React Native (`0.89.x`) if a maintainer requests a `reproducer-react-native` template repo.
