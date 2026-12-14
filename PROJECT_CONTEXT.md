# Project Context — VoiceOver "Page X of Y" ScrollView Reproducer

> **Privacy & PII note:** This repository is a clean, public, PII-free minimal reproducer for [react/react-native#60838](https://github.com/react/react-native/issues/60838). Do not add private app names, personal names, device UDIDs, or proprietary code.

## Upstream Issue

- **GitHub Issue:** [react/react-native#60838](https://github.com/react/react-native/issues/60838) — *VoiceOver announces "Page X of Y" ~1s after switching stacks back to a mounted ScrollView screen on iOS 27*
- **Current Labels:** `Needs: Author Feedback`, `Needs: Repro`
- **Triage Bot Requirement:** `react-native-bot` flagged `Needs: Repro` and requires a standalone minimal reproducer.

## Problem Summary

On **iOS 27** (observed on iPhone SE 3rd generation running iOS 27.2.1, build `24B156`), iOS VoiceOver announces a scroll page status — `"Page X of Y"` (such as `"Page 1 of 1"`, `"Page 1 of 2"`, or `"Page 2 of 3"`) — roughly **1 second** after switching navigation stacks back to an already-mounted screen containing a `ScrollView`.

- This happens even though the user **did not scroll**.
- The unsolicited announcement interrupts whatever element VoiceOver just focused on the returning screen.
- Running identical JavaScript code on **iOS 26.5.2** does not trigger the announcement (native binary and device-model parity between those two runs is not yet confirmed).
- Observed across **both** scrollable (multi-page) and non-scrollable (single-page) `ScrollView` content.
- Observed specifically when **switching across navigation stacks** while the original screen remains mounted in memory, rather than consistently on same-stack push/pop transitions.

## Observed Environment (Target Stack for This Demo)

This demo intentionally mirrors the exact stack where the symptom was observed so the issue can be reproduced reliably first (and later upgraded to React Native `0.89.x` / Expo SDK 58+ to verify against React Native's supported window):

| Component | Version / Config |
| --- | --- |
| Device observed | iPhone SE (3rd generation) |
| iOS version (reproduces) | iOS 27.2.1 (build 24B156) |
| iOS version (baseline, no repro) | iOS 26.5.2 |
| Xcode | 27.2 |
| React Native | `0.86.3` |
| Architecture | New Architecture (Fabric) — Old Architecture not tested |
| Expo | `~57.0.31` (Expo Router, dev client build) |
| `react-native-screens` | `~4.26.0` |
| `react-native-keyboard-controller` | `1.22.0` |

## Technical Notes & Council Findings (What We Know vs. Don't Know)

Distilled from our investigation thread and the 3-provider issue review (Claude, Grok, Gemini):

1. **UIKit wording source:** `"Page X of Y"` matches UIKit's default VoiceOver scroll status wording for `UIScrollView`, documented in Apple's [`accessibilityScrollStatus(for:)`](https://developer.apple.com/documentation/uikit/uiscrollviewaccessibilitydelegate/accessibilityscrollstatus(for:)).
2. **Fabric native surface (for context, not confirmed as root cause):** In Fabric, React Native's `ScrollView` is backed by `RCTEnhancedScrollView` (`packages/react-native/React/Fabric/Mounting/ComponentViews/ScrollView/RCTEnhancedScrollView.mm`), which installs an internal delegate splitter (`_delegateSplitter`) as `UIScrollView`'s delegate while returning `_publicDelegate` (`nil` by default) from its public `delegate` getter. Neither `RCTScrollViewComponentView` nor the delegates registered on `_delegateSplitter` currently adopt `UIScrollViewAccessibilityDelegate`.
3. **Why earlier workaround ideas were dropped:**
   - Overriding `-delegate` to dynamically return `self` risks breaking KVO and delegate save/restore.
   - Suppressing announcements only when content fits inside the viewport does **not** fix multi-page `"Page 1 of 2"` / `"Page 2 of 3"` announcements.
   - Unconditionally returning `@""` would wrongly mute legitimate three-finger scroll announcements.
4. **Open layer-isolation questions:** Because the bug was observed inside an Expo Router + `react-native-screens` app, the ~1-second post-navigation trigger could live in UIKit (iOS 27), React Native (`RCTEnhancedScrollView`), `react-native-screens`, or Expo Router.

## Demo App Design & Navigation Topology

To keep the reproducer minimal yet realistic and easy to test on a physical iPhone SE running iOS 27:

- **App theme:** Minimal **Grocery List** app with realistic demo data and a lightweight **Settings** screen.
- **Navigation topology:** Expo Router JS `<Tabs>` hosting **two independent nested `<Stack>` navigators** kept mounted in memory:
  1. **Groceries Stack (`(groceries)`):**
     - `index` — Grocery List rendered in a React Native `<ScrollView>`, with a toggle between **Multi-page (18 items, scrollable)** and **Single-page (4 items, non-scrollable)** so testers can reproduce both `"Page 1 of 2"` / `"Page 2 of 3"` and `"Page 1 of 1"`.
     - `item/[id]` — Pushed Item Detail screen (inside a `<ScrollView>`) to allow testing same-stack push/pop vs. cross-stack tab switching.
  2. **Settings Stack (`(settings)`):**
     - `index` — Lightweight Settings screen inside a `<ScrollView>` (Show Checked Items, Group by Aisle, Short List Mode, Reset Demo Data).
     - `repro-guide` — Pushed screen inside the Settings stack with the step-by-step VoiceOver test protocol and live environment readout.

## Steps to Reproduce with This App

1. Build and install an iOS development client on an iPhone SE (3rd generation) running iOS 27.2.1 (`npx expo run:ios --device`).
2. Enable **VoiceOver** in iOS Settings → Accessibility → VoiceOver (optionally enable **Caption Panel** to verify the spoken transcript).
3. Open the **Groceries** tab (Stack A). Keep default **Multi-page** mode (scrollable `ScrollView`) or switch to **Single-page** mode (non-scrollable `ScrollView`).
4. Optionally push an item detail screen (`item/[id]`) and pop back to compare same-stack transitions.
5. Switch to the **Settings** tab (Stack B) while the Groceries stack stays mounted in memory (optionally push **VoiceOver Repro Guide** inside Stack B).
6. Switch back to the **Groceries** tab (Stack A) **without scrolling**.
7. Wait **1 to 2 seconds** after VoiceOver focus lands on the screen.

### Expected Behaviour
- VoiceOver makes **no** scroll page status announcement when returning without scrolling.
- An intentional three-finger scroll on a multi-page `ScrollView` still announces `"Page 2 of 3"` (or the current page).

### Actual Behaviour (iOS 27)
- Roughly 1 second after returning to the mounted `ScrollView` screen, VoiceOver announces `"Page X of Y"` (e.g., `"Page 1 of 1"`, `"Page 1 of 2"`, or `"Page 2 of 3"`), interrupting the focused element's announcement.

## Follow-up Checklist for `#60838`

- [ ] Confirm reproduction on physical iPhone SE (iOS 27.2.1) with this Expo SDK 57 / RN `0.86.3` app.
- [ ] Record a short PII-free screen recording with VoiceOver Caption Panel running 2–3 seconds past focus landing.
- [ ] Capture `npx @react-native-community/cli info` output.
- [ ] Retest on latest supported React Native (`0.88.x` / `0.89.x`) and link the reproducer on `#60838`.
