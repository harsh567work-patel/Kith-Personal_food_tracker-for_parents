import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { createElement } from 'react';
import { translations, type Language, type TranslationDict } from '../i18n';

const STORAGE_KEY = 'kith_lang';

interface LanguageContextValue {
  lang: Language;
  t: TranslationDict;
  toggleLang: () => void;
  setLang: (next: Language) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

function readInitialLang(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'en' || saved === 'hi') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLang);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'en' ? 'hi' : 'en');
  }, [lang, setLang]);

  return createElement(
    LanguageContext.Provider,
    { value: { lang, t: translations[lang], toggleLang, setLang } },
    children,
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return ctx;
}
