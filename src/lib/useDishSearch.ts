import { useMemo, useState } from 'react';
import Fuse from 'fuse.js';
import rawDishes from '../data/dishes.json';
import type { Dish } from './database.types';

const allDishes = rawDishes as Dish[];

const QUICK_PICK_CODES = [
  'ASC096', // Chapati/Roti
  'ASC001', // Hot tea (Garam Chai)
  'ASC144', // Idli
  'BFP554', // Rice dal porridge (Chawal dal ki khichdi)
  'ASC469', // Sprouted moong poha
  'ASC126', // Curd rice
  'ASC047', // Cracked wheat porridge (Meetha daliya)
  'ASC105', // Paneer parantha
];

export function useDishSearch() {
  const [query, setQuery] = useState('');

  const fuse = useMemo(
    () =>
      new Fuse(allDishes, {
        keys: [
          { name: 'nameEn', weight: 0.7 },
          { name: 'nameHi', weight: 0.3 },
          { name: 'servingUnit', weight: 0.1 },
        ],
        threshold: 0.35,
        ignoreLocation: true,
        minMatchCharLength: 2,
      }),
    [],
  );

  const quickDishes = useMemo(() => {
    const byCode = new Map(allDishes.map((d) => [d.foodCode, d]));
    const picks = QUICK_PICK_CODES.map((c) => byCode.get(c)).filter(
      (d): d is Dish => Boolean(d),
    );
    return picks.length > 0 ? picks : allDishes.slice(0, 8);
  }, []);

  const results = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return [];
    return fuse.search(trimmed, { limit: 12 }).map((r) => r.item);
  }, [fuse, query]);

  return {
    query,
    setQuery,
    results,
    quickDishes,
    totalCount: allDishes.length,
  };
}
