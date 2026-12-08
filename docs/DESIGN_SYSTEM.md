# Findly Campus — Design System

## Tokens (`client/src/styles/tokens.css`)
- **Theme Support**: Light (default) and Dark (`[data-theme='dark']`), controlled by `ThemeContext` with `system`, `light`, and `dark` preferences persisted in `localStorage` (`findly_theme`).
- **Colors**:
  - Primary: `#4F46E5` (hover `#4338CA`)
  - Accent: `#14B8A6`
  - Lost: `#F59E0B` (`--color-lost`)
  - Found: `#10B981` (`--color-found`)
  - Semantic: `--color-success`, `--color-warning`, `--color-danger`, `--color-info`
- **Typography**: `Inter` with system sans fallback; scale `12 / 14 / 16 / 20 / 24 / 32 / 40` px.
- **Spacing & Radii**: 4-pt spacing scale (`4, 8, 12, 16, 24, 32, 48, 64`), radii `8px` (inputs/buttons), `12px` (toasts/dropzone), `16px` (cards), `999px` (pills).
- **Motion**: `150–200ms` `cubic-bezier(0.16, 1, 0.3, 1)` with `prefers-reduced-motion` respected in `base.css`.

## Components (`client/src/components/ui/`)
All 16 core primitives are exported from `client/src/components/ui/index.js` and previewed at `/dev/ui`:
- `Button`, `Input`, `Select`, `FileDropzone`
- `Card`, `Badge`, `Avatar`, `Skeleton`, `EmptyState`, `Tooltip`
- `Modal`, `Drawer`, `Tabs`, `Stepper`, `Pagination`, `ToastContainer`

## Layout (`client/src/components/layout/`)
- `AppShell` combines `Sidebar` (desktop `>= 1024px`), `TopBar` (global search, theme toggle, notifications bell, profile avatar), and `BottomNav` (mobile `< 1024px` with prominent `+ Report` button).
- Maximum content width is `1200px` (`--max-content-width`).
