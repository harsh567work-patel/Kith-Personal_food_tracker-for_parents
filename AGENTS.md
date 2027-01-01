# AGENTS.md: Kith Health (family meal tracker)

## What this is
A web app where a parent logs meals in a few taps and their child, living far away, sees them. Parents' comfort comes first. The child side is supportive, never policing.

## Stack
React + Vite + TypeScript, Tailwind CSS, shadcn/ui, Lucide icons, React Router, Fuse.js (dish search), Recharts (charts, later), Supabase (Postgres, Auth, Storage). Deploy on Vercel. No Flutter, no native code. Capacitor only if users ask for an app.

## Product rules (do not break)
1. Logging a meal takes at most 3 taps: search, tap the dish, save.
2. Parent screens use large text (16px minimum body, 44px minimum tap targets), no pop-ups, no streaks, no scolding.
3. Parents can always see what their child can see.
4. Child-facing wording is supportive ("Mom had lunch"), never corrective.
5. Hindi and English must both work. All UI strings live in `src/i18n/`; never hard-code text in components.
6. Nutrition values are estimates. Label them that way in the UI.

## Design tokens (match the landing page)
Serif headings, deep green primary buttons, off-white background, warm tones, grayscale-style food photos. Keep tokens in `tailwind.config` and `src/styles/tokens.css` only.

## Data
- Dishes: Anuvaad INDB (cooked dishes with serving units such as katori and piece), imported with a script in `scripts/import-indb.ts`.
- Raw-food nutrients: IFCT 2017 (Zenodo package), used only to fill gaps.
- Check dataset licences before shipping. Record the source and the licence in `docs/DATA.md`.
- After every import, print the row count and 5 sample rows. Do not trust counts from memory.

## Security
- Row-level security on every table. A user reads and writes only rows with their own `family_id`; `meal_logs` inserts require `eater_id = auth.uid()`.
- The client uses only the Supabase anon key. Never put the service-role key in the repo or the browser. Secrets go in `.env.local`, which is git-ignored; keep `.env.example` current.
- Photos go in a private Storage bucket and are shown through signed URLs.

## Code conventions
- Small components, one responsibility each; data access in `src/lib/` hooks, never inside UI components.
- Strict TypeScript; generate DB types with the Supabase CLI.
- Folders: `src/pages`, `src/components`, `src/lib`, `src/i18n`, `scripts`, `docs`.
- Run `npm run lint` and `npm run build` before declaring any task done.

## Working style
- Work one phase at a time from `docs/PLAN.md`. Do not start the next phase without being asked.
- Phase 1 scope is exactly: join-code sign-in, dish search, log a meal, child sees it live. Do not add charts, video or an AI summary yet.
- Ask before adding any new dependency.
- At the end of each task, list what changed and how to test it by hand on a phone.

## Out of scope for v1
Video logging, barcode scanning, AI-generated advice, native apps, payments.
