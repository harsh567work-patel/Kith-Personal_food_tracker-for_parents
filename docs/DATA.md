# Data Sources & Licences — Kith Health

All nutritional values in Kith Health are **estimates** for home-cooked meals and must be labeled as estimates in the UI.

---

## 1. Anuvaad Indian Nutrient Databank (INDB) — Primary Dish & Serving Dataset
- **Source:** Anuvaad Solutions / University of Edinburgh & collaborators — *Indian Nutrient Databank (INDB)* (`ANUVAAD_INDB_2024.xlsx`, updated July 2024)
- **URLs:**
  - Portal: https://www.anuvaad.org.in
  - Research paper: https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11277795/ (PMCID: `PMC11277795`)
  - Source repository: https://github.com/lindsayjaacks/Indian-Nutrient-Databank-INDB-
- **Contents (verified from `ANUVAAD_INDB_2024.xlsx`):**
  - 2,109 total rows (1,014 composite Indian cooked recipes + raw ingredient items)
  - 917 entries include household `servings_unit` values (`bowl`, `plate`, `chapati`, `piece`, `cup`, etc.) and per-serving nutrient columns alongside per-100g values.
  - Underlying sources recorded in `primarysource` / `notes 2`: `ifct2017` (528), `asc_manual` (490), `bfp_manual` (376), `ifct2004` (369), `open_source_recipes` (148), `ukfct` (144, UK CoFID), `usda` (54, USDA FoodData Central).
- **Licence & Attribution:**
  - The INDB paper (`PMC11277795`, *Current Developments in Nutrition*) is open access under a **Creative Commons Attribution (CC BY)** licence; the INDB files and recipe/unit spreadsheets are distributed as open-access research resources.
  - **Shipping note:** Retain attribution to Anuvaad / INDB (`PMC11277795`) in app documentation and verify any commercial redistribution terms for upstream cookbook-derived recipes (`asc_manual` / `bfp_manual`) before public commercial launch.

---

## 2. Indian Food Composition Tables (IFCT 2017) — Raw Food Gap-Fill Reference
- **Source:** ICMR–National Institute of Nutrition (NIN), Hyderabad; structured software package `@ifct2017/compositions` (v2.0.5 / v2.0.7) via Zenodo.
- **URLs:**
  - Official ICMR-NIN PDF: https://www.nin.res.in/ebooks/IFCT2017.pdf
  - Zenodo package: https://zenodo.org/records/7088590
- **Contents (verified from `ifct2017.zip`):**
  - 528 key Indian raw foods and 150+ nutrient components.
- **Licence:**
  - Software/CSV package (`@ifct2017/compositions` by Subhajit Sahu): **MIT License** (verified in `LICENSE` inside `ifct2017.zip`).
  - Underlying IFCT 2017 nutritional data: published by ICMR-NIN for public/academic/health reference with attribution.

---

## 3. Import Audit Log
*(Updated from `npm run import:indb` output — never recorded from memory.)*
- **Run:** `npm run import:indb` (`ANUVAAD_INDB_2024.xlsx` → `src/data/dishes.json` & `supabase/seed.sql`)
- **Total row count:** `1014` cooked dishes (`19` curated Devanagari Hindi labels; unreviewed dishes fall back to INDB English/local names)
- **5 sample rows:**
  1. `ASC001` — `Hot tea (Garam Chai)` (`tea cup`, 34 kcal)
  2. `ASC002` — `Instant coffee` (`tea cup`, 104 kcal)
  3. `ASC003` — `Espreso coffee` (`tea cup`, 82 kcal)
  4. `ASC004` — `Iced tea` (`tall glass`, 33 kcal)
  5. `ASC005` — `Raw mango drink (Aam panna)` (`tall glass`, 96 kcal)
