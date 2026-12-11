---
name: "BugDesk Design System"
description: "Minimal, developer-focused SaaS design system for BugDesk (Report. Track. Resolve.) inspired by Linear, Vercel, and modern GitHub interfaces."
---

## Overview

BugDesk is a lightweight bug tracking and issue management platform for software engineering and QA teams. The design system embodies a **Minimalist, Technical, Developer-First** aesthetic—crisp neutral surfaces, high-density scannable data tables, subtle 1px hairline borders, and disciplined indigo accents.

The interface prioritizes clarity, speed, and keyboard-centric ergonomics. Light mode is the default, anchored by pure white cards on a cool slate-tinted canvas (`#F8FAFC`), with a first-class dark mode (`#09090B` / `#111114`) that preserves identical hierarchy and contrast.

**Do's and Don'ts:**
- **Do** use 1px hairline borders (`outline-variant`) and subtle tonal surface shifts to separate regions.
- **Do** pair every status and priority color with an icon or compact label—never rely on color alone.
- **Do** use `tabular-nums` for issue IDs (`BUG-001`), counts, timestamps, and chart metrics.
- **Don't** use gradients, glassmorphism (`backdrop-blur`), neon glows, oversized hero headings, or decorative illustrations.
- **Don't** use heavy drop shadows on cards; reserve soft shadows strictly for floating popovers, drawers, and modals.

## Colors

A neutral white, charcoal, and slate foundation paired with an Indigo (`#4F46E5`) primary accent. Status and priority semantic colors use high-contrast foregrounds on subtle tinted backgrounds.

```yaml
colors:
  status-open: "#475569"
  status-open-bg: "#F1F5F9"
  status-progress: "#2563EB"
  status-progress-bg: "#EFF6FF"
  status-testing: "#B45309"
  status-testing-bg: "#FFFBEB"
  status-resolved: "#15803D"
  status-resolved-bg: "#F0FDF4"
  priority-critical: "#B91C1C"
  priority-critical-bg: "#FEF2F2"
  priority-high: "#C2410C"
  priority-high-bg: "#FFF7ED"
  priority-medium: "#B45309"
  priority-medium-bg: "#FFFBEB"
  priority-low: "#475569"
  priority-low-bg: "#F1F5F9"
  light:
    primary: "#4F46E5"
    on-primary: "#FFFFFF"
    primary-container: "#EEF2FF"
    on-primary-container: "#312E81"
    secondary: "#475569"
    on-secondary: "#FFFFFF"
    secondary-container: "#F1F5F9"
    on-secondary-container: "#1E293B"
    tertiary: "#7C3AED"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#F5F3FF"
    on-tertiary-container: "#4C1D95"
    error: "#DC2626"
    on-error: "#FFFFFF"
    error-container: "#FEE2E2"
    on-error-container: "#991B1B"
    background: "#F8FAFC"
    on-background: "#0F172A"
    surface: "#FFFFFF"
    surface-dim: "#E2E8F0"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F8FAFC"
    surface-container: "#F1F5F9"
    surface-container-high: "#E2E8F0"
    surface-container-highest: "#CBD5E1"
    on-surface: "#0F172A"
    surface-variant: "#F1F5F9"
    on-surface-variant: "#475569"
    outline: "#64748B"
    outline-variant: "#E2E8F0"
    inverse-surface: "#0F172A"
    inverse-on-surface: "#F8FAFC"
    inverse-primary: "#818CF8"
  dark:
    primary: "#818CF8"
    on-primary: "#1E1B4B"
    primary-container: "#312E81"
    on-primary-container: "#E0E7FF"
    secondary: "#94A3B8"
    on-secondary: "#0F172A"
    secondary-container: "#1E293B"
    on-secondary-container: "#E2E8F0"
    tertiary: "#A78BFA"
    on-tertiary: "#2E1065"
    tertiary-container: "#4C1D95"
    on-tertiary-container: "#EDE9FE"
    error: "#F87171"
    on-error: "#450A0A"
    error-container: "#7F1D1D"
    on-error-container: "#FEE2E2"
    background: "#09090B"
    on-background: "#F8FAFC"
    surface: "#111114"
    surface-dim: "#09090B"
    surface-bright: "#27272A"
    surface-container-lowest: "#09090B"
    surface-container-low: "#18181B"
    surface-container: "#1F1F23"
    surface-container-high: "#27272A"
    surface-container-highest: "#3F3F46"
    on-surface: "#F8FAFC"
    surface-variant: "#27272A"
    on-surface-variant: "#A1A1AA"
    outline: "#71717A"
    outline-variant: "#27272A"
    inverse-surface: "#F8FAFC"
    inverse-on-surface: "#0F172A"
    inverse-primary: "#4F46E5"
```

## Typography

**Inter** serves both headline and body roles for crisp technical legibility, paired with **Source Code Pro** for issue identifiers (`BUG-001`), keyboard shortcut badges (`⌘K`), and timestamps.

Icons are rendered as inline Lucide-style outline `<svg>` elements (`16px` or `20px`, `stroke-width="1.75"`, `stroke-linecap="round"`, `stroke-linejoin="round"`). Do not load or use Material Symbols icon fonts.

```yaml
typography:
  headline-lg:
    fontFamily: "Inter"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 32px
    letterSpacing: -0.4px
  headline-md:
    fontFamily: "Inter"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  title-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.15px
  title-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.1px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

BugDesk uses a persistent left sidebar (`240px` expanded, collapsible to `64px` on desktop, and a slide-over drawer on mobile `390px`) paired with a `56px` sticky top navigation bar and a fluid main content area (`max-w-[1440px]`). All spacing adheres strictly to an `8px` base grid with `4px` micro-steps.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 24px
  page-margin: 24px
```

## Elevation & Depth

BugDesk uses **Low-Contrast Outlines** (`1px solid` `outline-variant`) as its primary structural boundary rather than heavy drop shadows. Cards, table rows, and sidebars sit flush with crisp borders. Subtle soft shadows (`0 4px 16px rgba(15, 23, 42, 0.08)`) are reserved exclusively for floating drawers, modals, dropdown menus, and toast notifications.

## Shapes

Compact, precision-engineered corner radii between `6px` and `10px`. Buttons, inputs, and badges use `6px` (`sm`) or `8px` (`DEFAULT`); cards, drawers, and modals use `8px` (`DEFAULT`) or `10px` (`md`); avatars and status dots use `full`.

```yaml
rounded:
  sm: 6px
  DEFAULT: 8px
  md: 10px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Interactions are crisp and immediate. Hover, focus, and toggle transitions settle in `120ms` (`ease-out`), while drawers and modal overlays enter in `200ms` (`cubic-bezier(0.16, 1, 0.3, 1)`). Respect `prefers-reduced-motion` and animate only `transform`, `opacity`, and color properties.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-in
```

## Voice & Content Strategy

- **Tone:** Direct, technical, and concise. Write like an engineering tool, never marketing fluff.
- **Capitalisation:** Sentence case for headings, form labels, and table headers; concise verb-noun labels for primary actions (`Create Issue`, `Save Changes`, `Clear Filters`).
- **Terminology:** Use `Issue` (never `Ticket`), `Project` (never `Board` when referring to the entity), `Priority` (`Critical`, `High`, `Medium`, `Low`), and `Status` (`Open`, `In Progress`, `Testing`, `Resolved`).
- **Formatting:** Use `BUG-001` monospace IDs, `tabular-nums` for counts and percentages, and concise dates (`Dec 10, 2026` or `2h ago`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
