/**
 * Imports Anuvaad INDB (ANUVAAD_INDB_2024.xlsx) cooked dishes with household
 * serving units (katori/bowl, chapati, piece, plate, etc.) into:
 *   1. src/data/dishes.json  (client-side Fuse.js search)
 *   2. supabase/seed.sql     (Postgres dishes table seed so meal_logs.dish_id FK matches)
 *
 * Only human-reviewed Devanagari Hindi names are written to nameHi; unreviewed
 * dishes keep nameHi = "" and display their original INDB English/local name.
 *
 * Always prints total row count and 5 sample rows after every import.
 */
import fs from 'node:fs';
import path from 'node:path';
import XLSX from 'xlsx';

export interface ImportedDish {
  id: string;
  foodCode: string;
  nameEn: string;
  nameHi: string;
  groupName: string;
  servingUnit: string;
  servingKcal: number;
  servingProteinG: number;
  servingCarbsG: number;
  servingFatG: number;
  servingFiberG: number;
  servingSugarG: number;
  servingCalciumMg: number;
  servingIronMg: number;
  servingSodiumMg: number;
  servingVitCMg: number;
  per100Kcal: number;
  source: string;
  isCooked: boolean;
}

const RAW_XLSX_PATH = path.resolve('scripts/raw/ANUVAAD_INDB_2024.xlsx');
const OUT_JSON_PATH = path.resolve('src/data/dishes.json');
const OUT_SQL_PATH = path.resolve('supabase/seed.sql');

// Curated Devanagari names only (no blind regex extraction from English text).
// Review and expand with parents in docs/HINDI_DISH_REVIEW.md.
const VERIFIED_HINDI_LABELS: Record<string, string> = {
  ASC001: 'गरम चाय',
  ASC002: 'इंस्टेंट कॉफी',
  ASC022: 'नमकीन लस्सी',
  ASC023: 'मीठी लस्सी',
  ASC024: 'अंडे का सैंडविच',
  ASC025: 'खीरे का सैंडविच',
  ASC047: 'मीठा दलिया',
  ASC048: 'सूजी / रवा दलिया',
  ASC059: 'अंडे की भुर्जी',
  ASC079: 'टमाटर का सूप',
  ASC096: 'रोटी / चपाती',
  ASC105: 'पनीर पराठा',
  ASC126: 'दही चावल',
  ASC144: 'इडली',
  ASC150: 'मक्की की रोटी',
  ASC469: 'अंकुरित मूंग पोहा',
  BFP144: 'सादी खिचड़ी',
  BFP147: 'सूजी की झटपट इडली',
  BFP554: 'दाल-चावल खिचड़ी',
};

const SERVING_UNIT_MAP: Record<string, string> = {
  bowl: 'katori / bowl',
  'small bowl': 'small katori',
  'soup bowl': 'large bowl',
  chapati: 'roti / chapati',
  roti: 'roti',
  parantha: 'parantha',
  piece: 'piece',
  plate: 'plate',
  cup: 'cup',
  glass: 'glass',
  'tall glass': 'tall glass',
  slice: 'slice',
  idli: 'idli',
  biscuit: 'biscuit',
  sandwich: 'sandwich',
  egg: 'egg',
  tablespoon: 'tbsp',
};

function toNum(val: unknown, decimals = 1): number {
  if (val === null || val === undefined || val === '') return 0;
  const parsed = Number(val);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  const factor = 10 ** decimals;
  return Math.round(parsed * factor) / factor;
}

function normalizeUnit(raw: string): string {
  const cleaned = raw.trim().toLowerCase();
  if (!cleaned) return 'katori / bowl';
  return SERVING_UNIT_MAP[cleaned] ?? cleaned;
}

function sqlStr(val: string): string {
  return `'${val.replace(/'/g, "''")}'`;
}

function main(): void {
  if (!fs.existsSync(RAW_XLSX_PATH)) {
    throw new Error(`Missing source file: ${RAW_XLSX_PATH}`);
  }

  const workbook = XLSX.readFile(RAW_XLSX_PATH);
  const firstSheetName = workbook.SheetNames[0];
  const sheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });

  const dishes: ImportedDish[] = [];

  for (const row of rows) {
    const foodCode = String(row.food_code ?? '').trim();
    const nameEn = String(row.food_name ?? '').trim();
    if (!foodCode || !nameEn) continue;

    const source = String(row.primarysource ?? '').trim();
    const rawUnit = String(row.servings_unit ?? '').trim();
    const isCookedSource = ['asc_manual', 'bfp_manual', 'open_source_recipes'].includes(source);
    const hasServingUnit = rawUnit.length > 0;

    if (!hasServingUnit && !isCookedSource) {
      continue;
    }

    const per100Kcal = Math.round(toNum(row.energy_kcal, 0));
    const rawServingKcal = Math.round(toNum(row.unit_serving_energy_kcal, 0));

    // Guard against upstream unit-weight outliers (e.g., > 1400 kcal per single piece/serving)
    const servingReliable = rawServingKcal > 0 && rawServingKcal <= 1400;

    const servingKcal = servingReliable ? rawServingKcal : per100Kcal;
    const servingProteinG = servingReliable
      ? toNum(row.unit_serving_protein_g, 1)
      : toNum(row.protein_g, 1);
    const servingCarbsG = servingReliable
      ? toNum(row.unit_serving_carb_g, 1)
      : toNum(row.carb_g, 1);
    const servingFatG = servingReliable
      ? toNum(row.unit_serving_fat_g, 1)
      : toNum(row.fat_g, 1);
    const servingFiberG = servingReliable
      ? toNum(row.unit_serving_fibre_g, 1)
      : toNum(row.fibre_g, 1);
    const servingSugarG = servingReliable
      ? toNum(row.unit_serving_freesugar_g, 1)
      : toNum(row.freesugar_g, 1);
    const servingCalciumMg = servingReliable
      ? Math.round(toNum(row.unit_serving_calcium_mg, 0))
      : Math.round(toNum(row.calcium_mg, 0));
    const servingIronMg = servingReliable
      ? toNum(row.unit_serving_iron_mg, 1)
      : toNum(row.iron_mg, 1);
    const servingSodiumMg = servingReliable
      ? Math.round(toNum(row.unit_serving_sodium_mg, 0))
      : Math.round(toNum(row.sodium_mg, 0));
    const servingVitCMg = servingReliable
      ? toNum(row.unit_serving_vitc_mg, 1)
      : toNum(row.vitc_mg, 1);

    if (servingKcal <= 0 && servingProteinG <= 0 && servingCarbsG <= 0) {
      continue;
    }

    const groupName = String(row.food_group_nin ?? '').trim() || 'Cooked Dish';

    dishes.push({
      id: foodCode,
      foodCode,
      nameEn,
      nameHi: VERIFIED_HINDI_LABELS[foodCode] ?? '',
      groupName,
      servingUnit: servingReliable ? normalizeUnit(rawUnit) : '100g serving',
      servingKcal,
      servingProteinG,
      servingCarbsG,
      servingFatG,
      servingFiberG,
      servingSugarG,
      servingCalciumMg,
      servingIronMg,
      servingSodiumMg,
      servingVitCMg,
      per100Kcal,
      source: source || 'anuv_indb',
      isCooked: isCookedSource || hasServingUnit,
    });
  }

  fs.mkdirSync(path.dirname(OUT_JSON_PATH), { recursive: true });
  fs.writeFileSync(OUT_JSON_PATH, JSON.stringify(dishes, null, 2), 'utf-8');

  const sqlLines = [
    '-- Generated by scripts/import-indb.ts from ANUVAAD_INDB_2024.xlsx',
    `-- Total rows: ${dishes.length}`,
    'insert into public.dishes (',
    '  id, food_code, name_en, name_hi, group_name, serving_unit,',
    '  serving_kcal, serving_protein_g, serving_carbs_g, serving_fat_g, serving_fiber_g,',
    '  per100_kcal, source, is_cooked',
    ') values',
    dishes
      .map(
        (d, idx) =>
          `  (${sqlStr(d.id)}, ${sqlStr(d.foodCode)}, ${sqlStr(d.nameEn)}, ${sqlStr(d.nameHi)}, ${sqlStr(d.groupName)}, ${sqlStr(d.servingUnit)}, ${d.servingKcal}, ${d.servingProteinG}, ${d.servingCarbsG}, ${d.servingFatG}, ${d.servingFiberG}, ${d.per100Kcal}, ${sqlStr(d.source)}, ${d.isCooked})${idx === dishes.length - 1 ? '' : ','}`,
      )
      .join('\n'),
    'on conflict (id) do update set',
    '  name_en = excluded.name_en,',
    '  name_hi = excluded.name_hi,',
    '  group_name = excluded.group_name,',
    '  serving_unit = excluded.serving_unit,',
    '  serving_kcal = excluded.serving_kcal,',
    '  serving_protein_g = excluded.serving_protein_g,',
    '  serving_carbs_g = excluded.serving_carbs_g,',
    '  serving_fat_g = excluded.serving_fat_g,',
    '  serving_fiber_g = excluded.serving_fiber_g,',
    '  per100_kcal = excluded.per100_kcal,',
    '  source = excluded.source,',
    '  is_cooked = excluded.is_cooked;',
    '',
  ];

  fs.mkdirSync(path.dirname(OUT_SQL_PATH), { recursive: true });
  fs.writeFileSync(OUT_SQL_PATH, sqlLines.join('\n'), 'utf-8');

  const hindiCount = dishes.filter((d) => d.nameHi.length > 0).length;
  console.log(`\nImported Anuvaad INDB dishes -> ${OUT_JSON_PATH}`);
  console.log(`Generated Supabase seed SQL -> ${OUT_SQL_PATH}`);
  console.log(`Total row count: ${dishes.length} (curated Hindi labels: ${hindiCount})`);
  console.log('5 sample rows:');
  for (const sample of dishes.slice(0, 5)) {
    console.log(JSON.stringify(sample));
  }
}

main();
