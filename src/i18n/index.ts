import { en } from './en';
import { hi } from './hi';
import type { TranslationDict } from './types';

export type Language = 'en' | 'hi';

export const translations: Record<Language, TranslationDict> = {
  en,
  hi,
};

export type { TranslationDict };
