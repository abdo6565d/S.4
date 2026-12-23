"use client";
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { en, type Dictionary } from "@/lib/i18n/en";
import { ar } from "@/lib/i18n/ar";
import type { Lang } from "@/lib/types";

interface AppState {
  lang: Lang; setLang: (l: Lang) => void; t: Dictionary; dir: "ltr" | "rtl";
}
const Ctx = createContext<AppState | null>(null);
export const useApp = () => {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp must be used inside AppProviders");
  return ctx;
};

export default function AppProviders({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar"); // default first load: Arabic RTL; saved choice overrides

  useEffect(() => {
    const savedLang = localStorage.getItem("mf-lang") as Lang | null;
    if (savedLang === "ar" || savedLang === "en") setLangState(savedLang);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  const value = useMemo<AppState>(() => ({
    lang,
    setLang: (l) => { setLangState(l); localStorage.setItem("mf-lang", l); },
    t: lang === "ar" ? ar : en,
    dir: lang === "ar" ? "rtl" : "ltr",
  }), [lang]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
