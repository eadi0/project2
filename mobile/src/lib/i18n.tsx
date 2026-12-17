import { createContext, useCallback, useContext, useState } from "react";
import { DICT, type DictKey } from "@/lib/dict";
import type { Bi, Lang } from "@/lib/types";

export type { DictKey };

type Ctx = { lang: Lang; setLang: (l: Lang) => void };
const LangContext = createContext<Ctx>({ lang: "en", setLang: () => {} });
const STORAGE_KEY = "mk-lang";

/** English / Hindi, same dictionary and storage key as the website. */
export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => (localStorage.getItem(STORAGE_KEY) === "hi" ? "hi" : "en"));
  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    localStorage.setItem(STORAGE_KEY, l);
  }, []);
  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

export function useT() {
  const { lang } = useLang();
  return useCallback((key: DictKey) => DICT[key][lang], [lang]);
}

/** UI string; use inside <Txt>. */
export function T({ k }: { k: DictKey }) {
  const { lang } = useLang();
  return <>{DICT[k][lang]}</>;
}

/** bilingual data value (kit name, recipe step) */
export function L({ v }: { v: Bi }) {
  const { lang } = useLang();
  return <>{v[lang]}</>;
}

export function useServes() {
  const { lang } = useLang();
  return useCallback(
    (n: number) =>
      lang === "hi" ? `${n} ${n === 1 ? "व्यक्ति" : "लोगों"} के लिए` : `for ${n} ${n === 1 ? "person" : "people"}`,
    [lang],
  );
}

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
