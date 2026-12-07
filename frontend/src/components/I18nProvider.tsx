"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import enDict from "../../public/locales/en.json";
import msDict from "../../public/locales/ms.json";

export type Language = "ms" | "en";
export type TranslationKey = keyof typeof msDict;

const DICTIONARIES: Record<Language, Record<TranslationKey, string>> = {
  ms: msDict,
  en: enDict
};

const STORAGE_KEY = "agrocare_lang";

interface I18nContextValue {
  lang: Language;
  setLang: (lang: Language) => void;
  t: (key: TranslationKey) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>("ms");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "ms" || saved === "en") {
      setLangState(saved);
      document.documentElement.lang = saved;
    } else {
      document.documentElement.lang = "ms";
    }
  }, []);

  const setLang = useCallback((nextLang: Language) => {
    setLangState(nextLang);
    window.localStorage.setItem(STORAGE_KEY, nextLang);
    document.documentElement.lang = nextLang;
  }, []);

  const t = useCallback(
    (key: TranslationKey): string => DICTIONARIES[lang][key] ?? DICTIONARIES.ms[key] ?? key,
    [lang]
  );

  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error("useI18n must be used within I18nProvider");
  }
  return ctx;
}
