"use client";
import Image from "next/image";
import { asset } from "@/lib/asset";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useApp } from "@/components/providers/AppProviders";
import { MINDFORGE_FACEBOOK } from "@/data/social";

export default function Header() {
  const { t, lang, setLang } = useApp();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const links = [
    ["/courses", t.nav.courses], ["/courses#courses", t.nav.levels],
    ["/#partners", t.nav.partners], ["/about", t.nav.about],
  ] as const;
  const isActive = (href: string) => href === "/courses" ? pathname.startsWith("/courses") : pathname === href;
  return (
    <header className="sticky top-0 z-50 border-b border-navy-100/80 bg-white/95 shadow-[0_2px_18px_rgba(8,37,68,.06)] backdrop-blur">
      <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3 px-4 py-2 sm:px-8">
        <Link href="/" className="shrink-0" aria-label="MindForge home">
          <Image src={asset("/logo/mindforge-logo.png")} alt="MindForge — STEAM and Robotics Education" width={170} height={102} className="h-14 w-auto sm:h-16" priority />
        </Link>
        <nav className="hidden items-center gap-8 text-[17px] font-semibold text-navy-900 xl:flex">
          {links.map(([href, label]) => (
            <Link key={href + label} href={href}
              className={`relative py-2 transition hover:text-brand-600 ${isActive(href) ? "after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[3px] after:rounded-full after:bg-brand-500" : ""}`}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <a href={MINDFORGE_FACEBOOK} target="_blank" rel="noreferrer" aria-label={t.footer.facebook} title={t.footer.facebook}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-[#1877f2] text-xl font-black text-white transition hover:bg-[#1466d6]">f</a>
          <button onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="rounded-full border-2 border-navy-800 px-3.5 py-1.5 text-sm font-extrabold text-navy-800 transition hover:bg-navy-800 hover:text-white"
            aria-label="Switch language / تبديل اللغة">
            {lang === "ar" ? "EN" : "عربي"}
          </button>
          <Link href="/booking" className="hidden items-center gap-2 rounded-full bg-brand-500 px-6 py-3 font-bold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-brand-600 sm:inline-flex">
            {t.nav.bookNow} <span aria-hidden>→</span>
          </Link>
          <button className="rounded-lg p-2 text-2xl leading-none text-navy-900 xl:hidden" onClick={() => setOpen(!open)} aria-label="Menu">☰</button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-navy-100 bg-white px-6 py-4 xl:hidden">
          <div className="flex flex-col gap-3 font-semibold text-navy-800">
            {links.map(([href, label]) => <Link key={href + label} href={href} onClick={() => setOpen(false)}>{label}</Link>)}
            <Link href="/booking?type=trial" onClick={() => setOpen(false)} className="font-bold text-emerald-600">🎁 {t.trial.cta}</Link>
            <Link href="/booking" onClick={() => setOpen(false)} className="font-bold text-brand-600">{t.nav.bookNow} →</Link>
          </div>
        </nav>
      )}
    </header>
  );
}
