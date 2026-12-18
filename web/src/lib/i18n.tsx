"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DICT, type DictKey } from "./dict";
import type { Bi, Lang } from "./types";

export type { DictKey };

type Ctx = { lang: Lang; setLang: (l: Lang) => void };
const LangContext = createContext<Ctx>({ lang: "en", setLang: () => {} });

const STORAGE_KEY = "mk-lang";

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync from localStorage after hydration
    if (saved === "hi" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem(STORAGE_KEY, l);
  }, []);

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

export function useT() {
  const { lang } = useLang();
  return useCallback((key: DictKey) => DICT[key][lang], [lang]);
}

/** UI string from the dictionary. Usable inside Server Components. */
export function T({ k }: { k: DictKey }) {
  const { lang } = useLang();
  return <>{DICT[k][lang]}</>;
}

/** Bilingual data value (product name, step text...). */
export function L({ v }: { v: Bi }) {
  const { lang } = useLang();
  return <>{v[lang]}</>;
}

/** "for 2 people" / "2 लोगों के लिए" — word order differs, so it can't be glued from parts. */
export function ServesLabel({ serves }: { serves: number }) {
  const { lang } = useLang();
  if (lang === "hi") return <>{serves} {serves === 1 ? "व्यक्ति" : "लोगों"} के लिए</>;
  return <>for {serves} {serves === 1 ? "person" : "people"}</>;
}

/** Error code from the backend → translated message key. */
export function errorKey(code: string): DictKey {
  const key = `err.${code}`;
  return key in DICT ? (key as DictKey) : "err.UNKNOWN";
}

export function useFormatDate() {
  const { lang } = useLang();
  return useCallback(
    (iso: string) =>
      new Date(iso).toLocaleString(lang === "hi" ? "hi-IN" : "en-IN", {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      }),
    [lang],
  );
}

/** "Wed, 23 Dec" from "2026-12-23" (a calendar date, no time zone shifts). */
export function useFormatDay() {
  const { lang } = useLang();
  return useCallback(
    (isoDate: string) => {
      const [y, m, d] = isoDate.split("-").map(Number);
      return new Date(y, m - 1, d).toLocaleDateString(lang === "hi" ? "hi-IN" : "en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      });
    },
    [lang],
  );
}
