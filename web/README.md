# Voice Ledger: web

The Next.js front end of Voice Ledger: a mobile-first PWA for Indian shopkeepers. This guide covers
the web app's design system and component conventions. For running the whole project (web + api +
database), see the [root README](../README.md).

## Stack

| Area    | Choice                                                                         |
| ------- | ------------------------------------------------------------------------------ |
| App     | Next.js 16 (App Router, Turbopack), React 19, TypeScript (strict)              |
| Styling | SCSS Modules + global SCSS design tokens (no Tailwind, no CSS-in-JS)           |
| Forms   | react-hook-form + zod (`@hookform/resolvers`)                                  |
| i18n    | next-intl, English + Hindi, locale in the `NEXT_LOCALE` cookie (no URL prefix) |
| Fonts   | `next/font/google`: Noto Sans + Noto Sans Devanagari                           |
| Icons   | lucide-react                                                                   |
| Data    | The Express API (`../api`), reached through `src/lib/api-client.ts`            |
| Tests   | Vitest + React Testing Library                                                 |

## Talking to the API

- `next.config.ts` rewrites `/api/:path*` to `${API_URL}/api/:path*`. The browser only ever talks
  to the web origin, so the refresh cookie (`httpOnly`, `SameSite=Lax`, `Path=/api/auth`) is
  first-party and no CORS is needed.
- `src/lib/api-client.ts` is a small typed fetch wrapper. The access token is kept in memory only.
  On a 401 the client refreshes once (shared by concurrent calls) and retries. Every error
  response becomes the shared `AppError` (`code`, `message`, `details`, `status`).
- `(app)` routes are wrapped in `SessionGate` (`src/app/(app)/session.tsx`). It calls `GET /api/me`,
  redirects to `/login?next=…` on 401, and shows a create-shop form when the user has no shop yet.
- Request and response types and zod schemas come from `@voice-ledger/shared`.

Env: `API_URL` (see `.env.example`). Locally it defaults to `http://localhost:4000`. On Vercel the
build fails if it is not set.

## Routes

| Route           | What it is                                              |
| --------------- | ------------------------------------------------------- |
| `/login`        | Email + password sign in                                |
| `/register`     | Create account + shop                                   |
| `/`             | Home: balances from `GET /api/summary`, mic placeholder |
| `/parties`      | Parties (placeholder)                                   |
| `/parties/[id]` | Party detail (placeholder)                              |
| `/settings`     | Language switch, sign out                               |
| `/dev/ui`       | Component showcase. 404 when `NODE_ENV=production`      |

## Folder structure

```
messages/{en,hi}.json        UI strings (same keys; a test enforces this)
public/                      manifest.webmanifest, icons/ (192, 512)
src/
  app/                       routes, layout.tsx, fonts.ts, error/not-found
    (app)/                   signed-in area: SessionGate, AppShell + BottomNav
    (auth)/login, register   auth screens
    dev/ui/                  component showcase
  components/
    ui/                      generic building blocks, no business words
    domain/                  ledger-specific (MicButton, AmountText, ...)
    layout/                  AppShell, BottomNav, PageHeader
  styles/                    design tokens (abstracts/), base styles, global.scss
  lib/                       api-client, auth-errors, cn
  hooks/useRecorder.ts       recording hook stub
  i18n/                      config, request config (cookie), setLocale server action
  types/                     global type augmentation (next-intl messages)
  test/setup.ts              jest-dom matchers, cleanup
```

## Conventions

- **Money is integer paise.** Use `formatInr`, `parseRupeesToPaise` and `paiseToRupees` from
  `@voice-ledger/shared`. They never use floating-point arithmetic.
- **No hardcoded text in components.** Labels come from props or next-intl.

## Design system

Tokens live in `src/styles/abstracts/_tokens.scss`. `base/_css-vars.scss` emits them as CSS custom
properties on `:root`. Any SCSS file can use them without relative paths:

```scss
@use 'abstracts' as *;

.price {
  padding: space(2) space(4);          // 0.5rem 1rem
  font-size: font-size(lg);            // 1.125rem
  color: color(receivable);            // var(--color-receivable)
  border-radius: radius(md);           // 0.5rem
  @include focus-ring;

  @include breakpoint-up(md) { ... }   // min-width: 48rem
}
```

- Functions: `space(n)`, `color(name, shade?)`, `font-size(step)`, `line-height(name)`,
  `radius(name)`, `z(layer)`, `size(name)`.
- Mixins: `breakpoint-up`, `touch-target`, `focus-ring`, `visually-hidden`, `truncate`,
  `text-style(step)`, `motion-safe`, `transition(props...)`.
- `color()` returns a `var(--color-*)` reference, so a future `[data-theme='dark']` block can re-point
  colours at runtime. Semantic aliases (`--color-bg`, `--color-surface`, `--color-text`,
  `--color-text-muted`, `--color-border`, `--color-focus-ring`, ...) point at palette variables.
- Animations run inside `motion-safe`. The global reset also shortens motion under
  `prefers-reduced-motion: reduce`.
- **Stylelint enforces the rules:** hex or named colours, `px` units and raw `rem`/`em` values for
  font-size, spacing, inset and radius fail everywhere except `_tokens.scss`.

### Adding a token

1. Add it to the right map in `_tokens.scss` (for example `$spacing: (..., 20: 5rem)`).
2. It is emitted automatically as a CSS variable (`--space-20`) and available through the matching
   function (`space(20)`).
3. If it is a new kind of token, add a map plus a loop in `base/_css-vars.scss` and, if useful, a
   function in `_functions.scss`. Add the function name to `scss/function-no-unknown` in
   `.stylelintrc.json`.
4. For a new colour used for text, check contrast (below) and add it to the `/dev/ui` swatches.

### Contrast (WCAG AA)

Every text/background pair used by the components passes AA (4.5:1 for normal text):

| Text on background                           | Ratio            | Used by                       |
| -------------------------------------------- | ---------------- | ----------------------------- |
| text (neutral-900) on bg / surface           | 16.8 / 17.7      | body text                     |
| text-muted (neutral-700) on bg / neutral-100 | 9.8 / 9.3        | hints, captions, muted badge  |
| text-subtle (neutral-500) on surface / bg    | 4.8 / 4.6        | placeholders, chevrons        |
| white on primary-500 / 600 / 700             | 6.3 / 8.2 / 11.0 | primary buttons, mic          |
| primary-700 on primary-50                    | 9.7              | primary badge, active nav     |
| receivable on surface / bg                   | 5.1 / 4.8        | AmountText                    |
| payable on surface / bg                      | 5.4 / 5.2        | AmountText, recording mic     |
| white on danger / success / info             | 5.6 / 5.1 / 6.7  | badges, toasts, danger button |
| neutral-900 on warning                       | 4.9              | warning badge                 |
| neutral-900 on accent-500                    | 8.3              | (reserved: text-on-accent)    |

Form-control borders use neutral-500 (4.8:1) to meet the 3:1 non-text rule. Neutral-300 is used
only for decorative dividers.

## Adding a component

1. Pick the folder: `ui/` (generic, no business words), `domain/` (ledger concepts) or `layout/`.
2. Create `Name/Name.tsx`, `Name/Name.module.scss`, `Name/Name.test.tsx` and `Name/index.ts`
   (`export { Name, type NameProps } from './Name';`). Add it to the folder's `index.ts`.
3. Type the props, spread the remaining native props, accept `className` (join with `cn()`), and use
   `forwardRef` for buttons and inputs. Express variants as props and map them to `data-*`
   attributes styled in the module.
4. Make it accessible: real elements, labels, `aria-*`, `@include focus-ring`, `@include touch-target`
   for anything tappable.
5. Take every user-visible string from props (or next-intl in pages).
6. Test that it renders, handles its main interaction, and exposes the right role and name
   (`getByRole(..., { name })`).
7. Add every variant to `src/app/dev/ui/Showcase.tsx`.
8. Add `'use client'` only when the component uses state, effects, context or browser APIs.
