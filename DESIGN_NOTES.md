# Light Design Direction — Minimal iOS Grocery List Demo

A lightweight inspiration pass across **Mobbin**, **Dribbble**, and **Behance** for a minimal, crisp iOS grocery list + settings demo app.

## References Reviewed

### Mobbin (Shipped iOS UI)
- [BitePal — Ingredients List](https://mobbin.com/screens/f68b0114-fd9d-4062-8263-47234f1a85ea?utm_source=other&utm_medium=ai-assistant&utm_source_platform=mcp): Clean inset rounded white card containing crisp two-column rows (bold item title left, muted unit/quantity right) separated by soft hairlines.
- [Erewhon — Grocery List](https://mobbin.com/screens/7725bc74-55aa-4463-82ec-067924b47fe4?utm_source=other&utm_medium=ai-assistant&utm_source_platform=mcp): Horizontal pill category filters (`All`, category tags) with a clear active pill and item count heading.
- [Brilliant — Settings](https://mobbin.com/screens/81350243-ef4c-4d4c-aab3-fb272d5f5e83?utm_source=other&utm_medium=ai-assistant&utm_source_platform=mcp): Airy light iOS settings list with leading icons, green native switches, chevrons for push navigation, and subtle section dividers.
- [Jomo — Settings](https://mobbin.com/screens/ecb928b5-6d8c-4677-9604-9ea5242a3525?utm_source=other&utm_medium=ai-assistant&utm_source_platform=mcp): Grouped inset card sections with uppercase/muted section headers and clear tap affordances.

### Dribbble & Behance (iOS Grocery List Concepts)
- Dribbble [`#grocery-list-app`](https://dribbble.com/tags/grocery-list-app) / [`#shopping-list-app`](https://dribbble.com/tags/shopping-list-app): Whitespace-first checklists, soft organic green accents, quick-add bar, and category grouping (Produce, Dairy, Bakery, Pantry).
- Behance iOS grocery list case studies: Native iOS HIG tab bar, SF typography hierarchy, clear checked-off visual feedback, and Dynamic Type / VoiceOver clarity.

## Visual Tokens ("Fresh Pantry")

| Token | Value | Usage |
| --- | --- | --- |
| `canvas` | `#F6F7F4` | Screen background (subtle alabaster tint) |
| `surface` | `#FFFFFF` | Inset grouped cards, rows, input fields |
| `border` | `#E4E8E2` | Hairline dividers & pill borders |
| `inkPrimary` | `#161C17` | Headings, item names, primary labels |
| `inkSecondary` | `#526056` | Quantities, aisles, helper copy (WCAG AA on white & canvas) |
| `inkMuted` | `#5E6B62` | Checked item titles, subtle captions (WCAG AA ≥ 4.8:1) |
| `accent` | `#1B7A4B` | Active tab, checkmarks, selected filter pill, switches (5.1:1 on white) |
| `accentSoft` | `#E7F4EC` | Soft badge backgrounds & active pill tints |
| `accentInk` | `#145C38` | Text inside `accentSoft` chips |
| `danger` | `#B91C1C` | Reset demo data / destructive confirmation |
| `radiusCard` | `16` | Grouped list cards |
| `radiusPill` | `999` | Filter pills & segmented controls |
| `spacing` | `8 / 12 / 16 / 20` | 4px base grid |

## Accessibility Rules (Critical for VoiceOver Repro)
- Standard native `<ScrollView>` without artificial VoiceOver hacks.
- Explicit `accessibilityRole`, `accessibilityState`, and concise `accessibilityLabel` on checkboxes, rows, pills, and switches so VoiceOver focus transitions are crisp and easy to observe during `#60838` testing.
- Minimum `44x44` touch targets on all interactive controls.
