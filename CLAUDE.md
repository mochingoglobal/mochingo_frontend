@AGENTS.md

# CLAUDE.md — mochingo_frontend

Next.js 16 (App Router) + React 19 + TypeScript (strict) + Tailwind CSS v4 frontend for the Mochingo QR platform. It talks to the Express backend in `../mochingo_backend` through an axios client.

## Commands

- `npm run dev` — dev server on http://localhost:3000
- `npm run build` — production build (also type-checks)
- `npm run start` — serve the production build
- `npm run lint` — ESLint (`eslint.config.mjs`, Next core-web-vitals + TypeScript rules)

The backend must be running on port 5010 for any data-driven page to work.

## Environment

Next loads `.env`, then `.env.local` (higher precedence). Template: `.env.example`.

- `NEXT_PUBLIC_API_URL` — **origin only, no `/api` suffix.** `src/lib/api.ts` appends `/api` itself. The repo's `.env` and `.env.example` include `/api`, which would produce `/api/api` if used; `.env.local` (`http://localhost:5010`) is the one that is correct.
- `NEXT_PUBLIC_GOOGLE_CLIENT_ID` — consumer Google sign-in. Falls back to `'mock-client-id'` in `Providers.tsx`, which will fail real sign-in.
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` — location search in `GooglePlaceSearch.tsx`.
- `NEXT_PUBLIC_APP_URL` — public base URL for generated QR links (defaults to `https://www.mochingo.com` in `src/lib/qrCodeGenerator.ts`).

Anything prefixed `NEXT_PUBLIC_` is shipped to the browser. Never put secrets in these variables.

## Layout

- `src/app/` — App Router pages.
  - `portal-x/*` — admin portal (QR management, categories, cards and ID-card builder, analytics, users, staff, data entry). `portal-x/layout.tsx` checks auth and redirects to `/portal-x/login`.
  - `staff/*` — sales staff area (assign QR, dashboard, history). `staff/layout.tsx` redirects non-`sales_staff` users to `/portal-x/qr-management`.
  - Public pages: `card/[token]`, `pet/[token]`, `dq/[token]` (dynamic QR redirect), `[categorySlug]`, `profile`, `setup`.
  - `api/proxy-image/route.ts` — server route that proxies remote images.
- `src/components/` — feature components (`CardSetupWizard`, `MultiLinkSetupWizard`, `PetTagSetupWizard`, `QRScanner`, `UserLoginButton`, `GooglePlaceSearch`, `qr-builder/*`).
- `src/components/ui/` — shadcn-style primitives on Radix UI (button, dialog, select, table, toast, …). Reuse these before adding new primitives.
- `src/lib/api.ts` — the single axios instance (`withCredentials: true`, base `${NEXT_PUBLIC_API_URL}/api`). On 401 under `/portal-x` or `/staff` it redirects to that area's login page.
- `src/lib/` — QR generation (`qrCodeGenerator`, `qrPdfGenerator`), scan scoring (`qrScanScore`), `utils.ts` (`cn` helper).
- `src/store/` — zustand stores: `authStore` (admin session, cookie-based) and `consumerAuthStore` (Google user, bearer token, persisted to localStorage).
- `src/types/` — shared TypeScript types (`qr.types`, `auth.types`, `category.types`, `onboarding.types`). Keep API response types here.
- `src/hooks/use-toast.ts` — toast hook used with `components/ui/toaster`.
- `public/` — brand assets (`icons/`, `images/brand/`, `favicons/`).

## Conventions

- Path alias: `@/*` → `src/*`. Use it instead of relative `../../` imports.
- Components that use hooks, stores, or browser APIs need `'use client'` at the top. Stores are `'use client'` too.
- Call the backend only through `api` from `@/lib/api`. Don't create new axios instances or raw `fetch` calls to the API.
- Server data: TanStack Query is installed (`@tanstack/react-query`, provider in `Providers.tsx`). Existing pages mostly use `useEffect` + local state; follow the page's current pattern unless you're refactoring it.
- Styling: Tailwind v4 utilities plus CSS variables in `src/app/globals.css` (e.g. `--mochingo-rich-black`, `text-mochingo-warm-oat`). Use the brand tokens; don't hard-code new colours.
- Icons: `lucide-react`. Brand SVGs live in `components/BrandIcons.tsx`.
- Use `cn()` from `@/lib/utils` to merge class names.
- Images: `next/image` for local/static assets; `next.config.ts` allows remote images from `https` hosts (Cloudinary uploads).
- The API returns `{ status, message, data }`. Read payloads from `res.data.data`.

## Auth model (frontend view)

- Admin/staff: the backend sets an httpOnly cookie. `checkAuth()` calls `GET /auth/me`. There is no token in JS. Staff are identified by `admin.role === 'sales_staff'`.
- Consumer: Google sign-in via `@react-oauth/google`, then `POST /consumer/auth/google`. The token is kept in `consumerAuthStore` and sent as `Authorization: Bearer`. The store is persisted to localStorage, so clear it on logout.

## Known issues

- `src/app/staff/layout.tsx` calls `api.post('/admin/auth/logout')`. That route does not exist. The backend route is `/api/auth/logout`. That request returns 404, so staff logout does not clear the session. Fix by changing the path to `/auth/logout`.
- `Providers.tsx` uses `'mock-client-id'` as a fallback for the Google client ID. Real consumer sign-in needs `NEXT_PUBLIC_GOOGLE_CLIENT_ID`.
- The repo root contains one-off helper scripts (`fix-builder.mjs`, `fix-builder2.mjs`, `replace.js`, `scratch/*`) and a stray `out.css`. They are not part of the app. Don't edit or import them.

## Working in this repo

- Read `node_modules/next/dist/docs/` for the relevant API before writing Next.js code (see the AGENTS.md note above). This is Next 16, which differs from older versions.
- Run `npm run lint` and `npm run build` before reporting a change as done.
- Don't commit `.env*`, `.next/`, or `node_modules/`.
