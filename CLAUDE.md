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
  - `qr-generator` — the free **Link QR** generator (never call it "Static QR" in the UI). The QR encodes the user's URL directly (no redirect). Tabs: Link QR (default) and Smart QR (`SmartQrIntro`: explanation, the free `SmartQrDemo` try-it (no login, nothing in the database, 10 minutes, no download; `/q/demo-…` shows the link instead of redirecting; a finished demo offers "Make a new demo QR", and the tab's saved demo is dropped on the next visit once it has ended or timed out) and links to `/smart-qr`; no pricing on this tab). The QR engine is `src/lib/freeQr.ts` (client-side canvas): 5 dot styles, 4 corner-frame and 4 corner-centre styles, optional logo (none by default; error correction is raised automatically), frames with call-to-action text, card effects, a plain-language scan-reliability check, PNG/JPEG/PDF export. UI lives in `src/components/qr-generator/`: `FreeQrGenerator` (orchestrator, layout: 1 column on phones, 2 from 1024px, 3 from 1280px; on phones, once a code exists the order is steps, preview, link, studio, download, the link card collapses to "Your link · Edit", and Generate scrolls to the preview; the preview/download wrapper uses `display: contents` below `lg` so the two cards can be ordered separately), `MiniPreviewBar` (phones only: slim live preview pinned under the header while the full preview card is off-screen, found with an IntersectionObserver; thumbnail opens `ExpandedPreview`, Download jumps to the download panel), `DesignStudio` (6 categories as tabs everywhere: a sticky swipeable row on phones that sits under the mini bar, six equal columns on desktop; plus collapsed Advanced options), `QrThumb` (live thumbnails drawn with the real engine), `QrPreviewCard`, `DownloadPanel`, `StepNav`, `QrTypeTabs`, shared `controls`. Generating requires the consumer Google login (`FreeQrSignInDialog`, login tagged `source: 'free_qr'`), and every press of Generate is recorded via `POST /consumer/free-qr/generations` (`src/lib/freeQrApi.ts`); the QR is only shown after that call succeeds. Keep it separate from `lib/qrCodeGenerator.ts`, which serves the admin dynamic-QR tools.
  - **Smart QR** (paid, re-pointable codes). Customer pages: `smart-qr` (package cards, "Build your own" always last), `smart-qr/checkout`, `smart-qr/pay/[id]` (**dummy payment**, replace when a gateway is chosen), `smart-qr/dashboard`, `smart-qr/qr/[id]`, `smart-qr/orders/[id]` (printable invoice), and `q/[token]` (scan redirect / "QR expired"; do not confuse with `s/[slug]`, the store pages). Components in `components/smart-qr/` (`QrEditor` is shared with admin and reuses the free generator Design Studio), API and types in `lib/smartQrApi.ts`, cart in `store/smartCartStore.ts` (sessionStorage). The browser never computes a price. Plan tools live in `components/smart-qr/PlanTools.tsx` (create one or many, `LevelSwitch`, choose-scan-counting sheet, buy more); `Sheet` renders in a portal. Creating many at once only creates (name prefix, start number, and "Where should they open?" in `BulkLinks.tsx`: decide later, one base link plus changing query parameters (count up with start/step, or a pasted list per parameter), or a pasted list of links; the pure rules are in `lib/smartQrBulk.ts` and the site sends the finished `destinations` list; too few/many links or values are a calm note while pasting and a plain red message only after Create is pressed, with one-click fixes such as "Use this same link for all N"; preview of first/last and all links); the PDF is a separate step (`PdfOptions`/`PdfSheet`, also reachable from the plan card) built in `lib/smartQrDesign.ts` with jsPDF: 1, 4, 6, 12 or 20 per A4 page, each QR with its name and printed code `0000-0000-0000` underneath. Quantities are entered as a total plus how many of those have scan count / full analytics (`slotsFromTotal`; the remainder is basic) in the customer builder and the admin package and offline-order forms. Customers see Renew only on expired plans. Pages use `components/site/BackButton` (history back with a fallback). `MyQrCodes.tsx` is the single "my QR codes" view (plan summary with usage bars, four action tiles "What would you like to do?", QR cards, a "How this works" explainer, plain-language wording); it is used by the profile page's "QR Codes" tab (`/profile?tab=qr-codes`) and by `smart-qr/dashboard` (which adds an Orders tab), so both always match. The account menu and sign-in popup are `components/UserLoginButton.tsx` (brand theme, shared by `SiteHeader` and the profile header; the popup renders in a portal because the header's blur would trap a fixed element). The profile "QR Codes" tab lists the Smart QRs the customer bought, and "Analytics" (`?tab=analytics`, `ProfileAnalytics`) shows total scans, scans per code and per-QR charts (analytics level only); the Dashboard tab's "Your QR codes" list is the older assigned dynamic QRs. Admin: `portal-x/smart-qr` with components in `components/admin-smart-qr/`.
  - `portal-x/users` is styled in the brand black + off-white (black surfaces and modal, off-white text; off-white fills only as the accent: active chip/tab, count pills, primary buttons, the highlighted stat tile) and split into `app/portal-x/users/page.tsx` plus `components/admin-users/` (`UserDetailSheet`, `UserAvatar`, `types.ts` with the filter/sort option lists). It has 7 segment chips with counts, search, Joined range, 7 sort options (also via column headers), a table on desktop and cards on phones, and a detail modal (bottom sheet on phones) with tabs for the user's free QR links (paged, newest/oldest, copy/open) and assigned QRs. Gotcha: `globals.css` has dark-theme `table`/`tbody td`/`tr` rules, so cells on light surfaces need explicit text-colour/border utility classes (arbitrary `[&_td]:` variants were not generated by the dev CSS build).
  - Homepage (`app/page.tsx`) has no product photos: hero (pure CSS/SVG pattern in `components/site/HeroBackground.tsx`: graph-paper grid, NFC arcs, grain, and a QR-code fragment that fills in once as a scan line sweeps across), a typographic "What we make" index, a numbered how-it-works sequence, the two QR panels (a real, server-generated QR via `components/site/StaticQr.tsx` that opens `${NEXT_PUBLIC_APP_URL}/qr-generator`, plus a ghost "coming soon" version), and a closing About section. `PageBackdrop` (same file) is the quiet static version used on `qr-generator`.
  - Homepage (`app/page.tsx`) and `qr-generator` share `components/site/SiteHeader.tsx` and `SiteFooter.tsx`. There is no standalone About page: the nav's About link points to `/#about` on the homepage.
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
