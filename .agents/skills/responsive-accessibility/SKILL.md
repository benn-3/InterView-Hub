---
name: responsive-accessibility
description: >-
  Guides mobile-first responsive layout engineering and WCAG-aligned keyboard and
  screen-reader accessibility for Interview Hub across 1440px, 1280px, 768px, and
  375px viewports without Tailwind CSS.
---

# Interview Hub Responsive & Accessibility Skill

Use this skill when reviewing or implementing responsive layouts, breakpoints, navigation drawers, tables, forms, modals, color contrast, focus management, or semantic HTML in `client/src/`.

## Mandatory Project Constraints

- **No Tailwind CSS**: Implement all responsive grids, media queries, and focus/contrast rules using native CSS in `client/src/styles/` and component/page stylesheets.
- **Preserve Existing Architecture & Features**: Do not modify backend APIs, MongoDB schemas, Google authentication flows, or user progress persistence.
- **No Unnecessary Dependencies**: Use native HTML semantics, ARIA attributes, CSS Grid/Flexbox, and existing React hooks.

## Responsive Layout Standards

1. **Four-Viewport Verification Matrix**:
   Every page and workspace must lay out cleanly without clipping, overlapping controls, or horizontal overflow at:
   - `1440px` (Desktop wide)
   - `1280px` (Laptop)
   - `768px` (Tablet / drawer transition)
   - `375px` (Mobile portrait)
2. **Zero Horizontal Overflow**:
   - Ensure `document.documentElement.scrollWidth <= window.innerWidth` at every breakpoint.
   - Replace unsafe fixed-minimum CSS Grid tracks like `minmax(360px, 1fr)` or `minmax(320px, 1fr)` with `minmax(min(320px, 100%), 1fr)` (or single-column `@media (max-width: 640px)`) so cards never exceed a `375px` viewport minus container padding.
   - Always give multi-column workspaces (`StudyMaterial` 3-column layout, `CodingWorkspace`, `MockInterview`, `LearningHub`) explicit `@media` breakpoints that stack sidebars/panels vertically on `<= 1024px` and `<= 768px` rather than leaving fixed `px` grid tracks active.
   - Wrap `<table ...>` elements in a scrollable container (`overflow-x: auto; max-width: 100%;`) so wide comparison tables never push the page body wider than `375px`.
3. **Mobile Navigation & Touch Targets**:
   - Ensure mobile users can access global search (`SearchModal`) from `Header.jsx` when `.header-center` hides at `<= 768px` (never leave `.mobile-only` blocked by inline `display: none`).
   - Make interactive buttons, tabs, and icon controls at least `36px`–`44px` tall/wide with clear spacing (`>= 0.5rem` gap) on touch screens.

## Accessibility Standards (Semantic HTML, Keyboard, Contrast, Focus)

1. **Semantic Landmarks & Headings**:
   - Keep proper landmark roles (`<header>`, `<nav aria-label="...">`, `<main>`, `<aside>`, `<footer>`) inside `Layout.jsx` and page views.
   - Maintain a logical heading hierarchy (`<h1>` once per main view -> `<h2>` sections -> `<h3>` cards) without skipping levels.
   - Use `<button type="button">` for actions and `<Link>` / `<a>` for navigation—never attach `onClick` to non-interactive `<div>` or `<span>` elements without keyboard handlers and proper semantics.
2. **Keyboard Accessibility & Focus States**:
   - Preserve visible `:focus-visible` outlines (`outline: 2px solid var(--accent-primary); outline-offset: 2px;`) across all interactive controls.
   - Never apply `outline: none` on inputs, textareas, or buttons (`SearchModal`, `SQLPracticeCard`, `MockInterviewCard`, `CodeEditorPane`, `StudyMaterial`) unless a visible container/border `:focus-within` ring replaces it.
   - Modals (`ConfirmModal`, `SearchModal`, `GoogleLoginModal`) and the mobile drawer (`Sidebar`) must support `Escape` dismissal, sensible initial focus, `role="dialog"`, `aria-modal="true"`, and `aria-labelledby`.
3. **Color Contrast (Dark & Light Modes)**:
   - Meet WCAG AA contrast (`>= 4.5:1` normal text, `>= 3:1` large text & UI borders/icons) in **both** dark mode and `[data-theme="light"]`.
   - Always pair dark code/editor surfaces (`--bg-code`) with high-contrast light text tokens (`--text-code`, `--text-code-muted`) and visible caret colors—never `--text-primary` on `--bg-code`.
   - Audit status banners, badges, and muted helper text (`--text-muted`, amber/emerald/rose badges) in light mode so pale backgrounds never carry bright pastel text.
4. **Forms & Accessible Labels**:
   - Pair every `<input>`, `<select>`, and `<textarea>` with a `<label htmlFor="...">` or explicit `aria-label` / `aria-describedby`.
   - Use `aria-expanded`, `aria-controls`, `aria-current="page"`, and `aria-live="polite"` where dynamic menus, tabs, timers, or status notices update.

## Audit Checklist Before Sign-Off

1. Check all `gridTemplateColumns` and `<table>` elements for `375px` overflow.
2. Tab through header, sidebar, forms, tabs, and modals using keyboard only.
3. Toggle Dark/Light themes and inspect code editors, badges, warnings, muted labels, and focus rings.
4. Confirm `cd client; npm run build` passes after any CSS/component changes.
