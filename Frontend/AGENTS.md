---
description: Core UI design rules for the MoneyTracker Frontend (Monochrome Ledger design system).
---

# MoneyTracker Frontend — Monochrome Ledger Design System Rules

Follow these UI design rules strictly across all pages, components, styles, and layouts in `Frontend`.

## 1. Color & Surface System
- **Strict Monochrome Foundation**: Use clean, light surfaces (`#F9F9F9` / `#FAFAFA` page background, `#FFFFFF` cards and tables) with deep charcoal ink (`#18181B`) for primary text, active states, and primary CTAs.
- **Hairline Borders Over Shadows**: Separate containers, table rows, and summary cells using crisp `1px` hairline borders (`#E4E4E7`) rather than drop shadows.
- **Semantic Financial Colors Only**: Reserve color strictly for financial meaning:
  - **Income / To Receive**: Muted forest green (`#15803D`).
  - **Expense / To Pay**: Muted brick red (`#B91C1C`).
  - **Category Dots**: Small `8px` muted color dots next to expense group names.

## 2. Typography & Numerals
- **Font Family**: `Plus Jakarta Sans` across all headings, navigation, labels, and body text.
- **Tabular Numerals**: Always apply `tabular-nums` to all currency amounts, dates, and summary metrics so columns align vertically.
- **Hierarchy**: Maintain clear contrast between page titles, uppercase micro-labels (`text-xs tracking-wider` for table headers/section labels), and right-aligned amounts.

## 3. Shape & Corner Radius (Google-Style Rounded)
- **Containers & Cards**: Generous `rounded-3xl` (`24px`) for summary strips, ledger tables, modal overlays, and management panels.
- **Inputs & Inner Rows**: `rounded-2xl` (`16px`) for textareas and nested list containers.
- **Interactive Pills**: `rounded-full` for buttons, segmented tab controls (`All` / `Income` / `Expense`), search inputs, category/type tags, and active sidebar navigation items.

## 4. Layout & Navigation
- **Persistent Shell**: Fixed `220px` left sidebar (`Overview`, `Transactions`, `Credits & Splits`, `Categories & People`, `Settings`) on desktop, converting to a docked bottom navigation bar on mobile.
- **Top Header**: Page title on the left, global quick actions (`+ Add Credit`, `+ Log Transaction`) on the right.
- **Data-Dense Utilitarian Tables**: Flat, scannable rows with generous padding, subtle hover states, and inline icon actions (`Edit` / `Delete`).
- **Focused Utility Forms**: Centered `max-width: 420px` single-column cards on a plain `#FAFAFA` background for Auth and Account Settings—no marketing sidebars or decorative clutter.

## 5. Motion & Interactivity
- **Micro-Interactions**: Subtle background hover highlights on table rows and nav items, plus tactile press states (`scale-[0.98]`, `150ms` transition) on buttons.
- **Entrance Transitions**: Smooth, staggered `fadeInUp` animations for cards/rows and scale-and-fade transitions for modals, with `prefers-reduced-motion` respected.
