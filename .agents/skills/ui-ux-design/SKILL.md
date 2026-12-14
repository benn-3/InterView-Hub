---
name: ui-ux-design
description: >-
  Guides SaaS dashboard UI/UX design for Interview Hub, including visual hierarchy,
  design-system tokens, navigation architecture, reusable surfaces, and loading,
  empty, error, and success states without Tailwind CSS or backend changes.
---

# Interview Hub UI/UX Design Skill

Use this skill when designing, auditing, or refining page layouts, visual hierarchy, navigation, design tokens, or UI states across the Interview Hub frontend (`client/src/`).

## Mandatory Project Constraints

- **Stack**: React 18 + Vite frontend (`client/`), Node.js + Express + MongoDB backend (`server/`).
- **No Tailwind CSS**: Style exclusively with CSS custom properties and vanilla CSS modules/stylesheets (`client/src/styles/` and co-located `.css` files).
- **No Architecture or Backend Changes**: Never modify Express APIs, Mongoose schemas, auth flows, `ProtectedRoute`, `AuthContext`, or progress tracking logic (`useProgress`, `storage.js`) during visual/UX work.
- **Preserve Functionality**: Keep all existing routes, Google SSO, cloud sync, bookmarks, spaced-repetition, coding/SQL practice, and readiness features intact.

## Design System & Token Discipline

1. **Single Source of Truth (`client/src/styles/variables.css`)**:
   - Define and consume tokens for backgrounds (`--bg-primary`, `--bg-secondary`, `--bg-tertiary`, `--bg-card`, `--bg-code`), text (`--text-primary`, `--text-secondary`, `--text-muted`, `--text-code`, `--text-code-muted`), borders (`--border-color`, `--border-light`, `--border-glow`), accents, shadows, and radii (`--radius-sm`, `--radius-md`, `--radius-lg`, `--radius-full`).
   - Verify **token parity** across dark (`:root`) and `[data-theme="light"]` themes. Never reference undefined variables (such as missing `--bg-hover`) or hardcode dark-only hex colors (`#fbbf24`, `#34d399`, `#fb7185`) on translucent backgrounds that lose contrast in light mode.
2. **Typography & Visual Hierarchy**:
   - Use `--font-heading` for `h1`–`h3` and key metrics, `--font-sans` for body/UI copy, and `--font-mono` for code, SQL, shortcuts, and tabular numeric stats.
   - Maintain a clear three-tier hierarchy per view: **Page Header** (title + subtitle + primary action) -> **Summary KPI / Status Strip** -> **Primary Workspace / Content Grid**.
   - Keep spacing on a predictable scale (`0.5rem`, `0.75rem`, `1rem`, `1.25rem`, `1.5rem`, `2rem`) with generous breathing room between sections (`1.5rem`–`2rem`).

## Navigation & Information Architecture

1. **Sidebar (`client/src/components/navigation/Sidebar.jsx`)**:
   - Group links into clear mental models (e.g., *Overview*, *Learn & Revise*, *Practice & Assess*, *Account*) rather than a flat, ungrouped list once item counts exceed 7–8.
   - Support desktop expand/collapse state and crisp active indicators without clutter.
2. **Top Header (`client/src/components/navigation/Header.jsx`)**:
   - Keep `PAGE_TITLES` synchronized with every route in `client/src/App.jsx` (including `/learning`, `/practice/mcqs`, `/sql-practice`, and dynamic subroutes).
   - Ensure global search trigger (`Ctrl K`), theme toggle, and profile menu remain discoverable at every viewport width.
3. **In-Page Tabs & Sub-navigation**:
   - Use pill/segmented tab bars (matching `.interview-tabs` / `.interview-tab-btn` patterns) for multi-mode workspaces (`LearningHub`, `MCQsPage`, `Coding`, `Flashcards`, `MockInterview`, `Revision`).

## Consistent Surfaces & Controls

- **Cards**: Standardize `.glass-panel` / card padding, borders, radius, and subtle hover borders. Avoid mixing ad-hoc card radii or mismatched shadow depths on the same screen.
- **Tables**: Give data and comparison tables consistent header styling (`--bg-tertiary`), row dividers (`--border-color`), cell padding, and horizontal scroll containers on narrow screens.
- **Buttons**: Enforce distinct visual weight:
  - *Primary CTA*: `--accent-primary` background, `#ffffff` text, `font-weight: 600`.
  - *Secondary*: `--bg-tertiary` background, `--border-color` border, `--text-primary` / `--text-secondary`.
  - *Danger / Destructive*: `--accent-danger-light` / `--accent-danger`, paired with `ConfirmModal` for irreversible actions.
- **Forms & Inputs**: Consistent height, padding, `--radius-md`, clear labels above inputs, helper text, and inline validation feedback.
- **Dialogs & Drawers**: Reuse `ConfirmModal` patterns with backdrop blur, `var(--bg-secondary)` surface, clear header/body/footer alignment, and click-outside + Escape dismissal.

## Required UI States

Every data-driven or interactive view must design explicit states—never blank space or raw `Loading...` text alone:
1. **Loading State**: Structured skeleton/loading card with clear status copy matching container geometry to minimize layout shift.
2. **Empty State**: Reuse or extend `client/src/components/common/EmptyState.jsx` with icon, concise title, explanatory description, and a clear next-action button or link.
3. **Error State**: Calm, high-contrast inline alert banner explaining what failed, whether offline/local fallback is active, and a retry action.
4. **Success / Feedback State**: Non-intrusive confirmation banners or inline indicators (saved notes, synced progress, submitted assessments) with clear dismissal or auto-clear.

## Workflow Checklist

1. Inspect the target page/component and its existing styles before changing anything.
2. Audit hierarchy, token usage, light/dark parity, and state coverage.
3. Propose or apply changes using existing shared components and CSS variables.
4. Verify light mode, dark mode, and all interactive states (loading, empty, error, success).
