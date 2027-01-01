# Kith Health — Implementation Plan

## Phase 1: Core Family Meal Loop (Current)
**Scope (strictly limited to):**
1. **Design tokens & bilingual foundation (`src/styles/tokens.css`, `tailwind.config.ts`, `src/i18n/`)**
   - Warm off-white background, deep green primary buttons, serif headings, 16px+ body text, 44px+ tap targets, Hindi + English string dictionaries.
2. **Supabase schema & RLS (`supabase/migrations/` or SQL setup)**
   - `families`, `profiles`, `dishes`, `meal_logs` with strict Row-Level Security (`family_id` scoping and `eater_id = auth.uid()` on inserts).
3. **Dataset import (`scripts/import-indb.ts`)**
   - Import Anuvaad INDB (2024) dishes with household serving units (`bowl`, `chapati`, `piece`, etc.) and print row count + 5 sample rows.
4. **Join-code sign-in**
   - Simple family join-code sign-in / creation for Parent (eater) and Child (supporter), backed by Supabase Auth.
5. **3-tap dish search & meal logging**
   - Instant Fuse.js search across INDB dishes → tap dish → save (with clear "estimated nutrition" label).
   - Parents can always see exactly what their child sees.
6. **Live child view**
   - Real-time Supabase subscription showing logged meals in supportive phrasing ("Mom had lunch"), with zero scolding, streaks, or pop-ups.

*Explicitly excluded from Phase 1: charts, video logging, AI summaries, barcode scanning, payments.*

---

## Phase 2: Meal Photos & Private Storage
- Optional meal photo capture/upload to a private Supabase Storage bucket.
- Signed URL rendering and grayscale-style warm photo presentation.

## Phase 3: Visual Nutrition Charts & End-of-Day Summary
- Daily calorie/macro breakdown charts with Recharts.
- Rule-based, supportive end-of-day nutrition summary (non-AI, labeled as estimates).

## Phase 4: Polish, Accessibility & Deployment
- Vercel production deployment, Supabase generated types verification, and phone usability testing.
