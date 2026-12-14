---
name: react-frontend-design
description: >-
  Guides maintainable React 18 and Vite frontend implementation for Interview Hub,
  enforcing component composition, reusable CSS architecture without Tailwind CSS,
  minimal dependencies, subtle transitions, and preservation of existing state/auth.
---

# Interview Hub React Frontend Design Skill

Use this skill when creating, refactoring, or auditing React components, pages, hooks, or stylesheets in `client/src/`.

## Mandatory Project Constraints

- **Architecture**: Preserve the React 18 + Vite (`client/src/`) setup, `React.lazy` route splitting in `client/src/App.jsx`, `AuthContext`, `useProgress`, `services/api.js`, `contentRegistry.js`, and shared logic under `shared/`.
- **No Tailwind CSS**: Do not install Tailwind, PostCSS utility frameworks, or CSS-in-JS libraries. Use CSS custom properties from `client/src/styles/variables.css` and standard CSS stylesheets.
- **Zero Unnecessary Dependencies**: Reuse existing packages (`react`, `react-dom`, `react-router-dom`, `lucide-react`, `react-markdown`, `rehype-highlight`, `remark-gfm`). Do not add UI kits or icon packs.
- **Preserve Existing Behavior**: Do not alter backend routes/models, break localStorage + MongoDB sync, or remove existing working components without clear justification and replacement.
- **Clean Code**: Keep components focused and readable; avoid redundant or noisy comments (document only non-obvious "why" decisions).

## React Component & Composition Standards

1. **Right-Sized Components**:
   - Keep presentational UI separate from complex orchestration when pages grow large (e.g., decompose multi-tab dashboards like `LearningHub.jsx` or `Flashcards.jsx` into focused section components rather than single 1,000+ line JSX files).
   - Reuse existing shared primitives first:
     - `client/src/components/common/`: `ProgressBar`, `DifficultyBadge`, `ImportanceBadge`, `EmptyState`, `ConfirmModal`, `SearchModal`, `SubjectCard`, `TopicCard`, `BookmarkButton`, `CompletionButton`.
     - `client/src/components/layout/` & `navigation/`: `Layout`, `Header`, `Sidebar`, `Footer`.
     - `client/src/components/markdown/`: `MarkdownViewer`, `CodeBlock`, `TableOfContents`.
2. **State & Data Flow**:
   - Keep auth (`useAuth`), progress (`useProgress`), and API calls (`services/api.js`) cleanly separated from styling concerns.
   - Memoize expensive derived curriculum/analytics computations (`useMemo`, `useCallback`) and clean up async effects with mount guards or `AbortController` to avoid state updates after unmount.
   - Preserve `React.lazy` boundaries and bundle performance (avoid eager imports of large data files inside lightweight shared components).

## CSS Architecture & Maintainability

1. **Stylesheet Organization**:
   - Global tokens live in `client/src/styles/variables.css`.
   - Base resets, typography, badges, `.glass-panel`, and keyframes live in `client/src/styles/global.css`.
   - Breakpoint adjustments and feature styles live in dedicated `.css` files (`Layout.css`, `Header.css`, `Sidebar.css`, `coding.css`, `interview.css`, etc.) imported by the component or page that owns them.
2. **Eliminate Duplicated Inline Styles**:
   - Avoid repeating large inline `style={{ ... }}` objects for cards, KPI grids, pill badges, tab strips, form inputs, and action buttons across pages.
   - Extract shared, semantic CSS classes (e.g., `.ih-page`, `.ih-page-header`, `.ih-kpi-grid`, `.ih-btn-primary`, `.ih-btn-secondary`, `.ih-tab-bar`, `.ih-table-wrap`) backed by CSS variables so hover, focus-visible, active, and responsive media rules work cleanly without inline JS hacks.
3. **Avoid Conflicting or Dead CSS**:
   - Verify every `var(--...)` custom property exists in both `:root` and `[data-theme="light"]` in `variables.css`.
   - Ensure classes applied in JSX (e.g., `.study-left-sidebar` or `.mobile-only`) actually have corresponding CSS rules and do not get overridden by inline `style={{ display: 'none' }}`.
   - Scope page-specific class names cleanly (prefix by feature such as `.coding-`, `.interview-`, `.companies-`, `.study-`) so styles never collide across routes.

## Subtle Transitions & Motion

- Use the existing timing tokens: `--transition-fast` (`150ms`), `--transition-normal` (`250ms`), `--transition-slow` (`350ms`), and `.animate-fade-in`.
- Keep hover and state transitions restrained (subtle border-color, background, or opacity shifts; avoid jarring scale jumps, bouncing cards, or layout-shifting transforms).
- Respect `@media (prefers-reduced-motion: reduce)` by disabling non-essential animations and transitions.

## Verification

- Run `cd client; npm run build` after frontend edits to confirm zero Vite/CSS/import regressions and clean chunk splitting.
