"use client";
import Link from "next/link";
import { useApp } from "@/components/providers/AppProviders";
export default function Footer() {
  const { t } = useApp();
  return (
    <footer className="bg-navy-900 text-white">
      <div className="mx-auto flex max-w-[1400px] flex-col items-center justify-between gap-3 px-6 py-5 text-sm sm:flex-row sm:px-10">
        <p className="font-extrabold">MindForge <span className="mx-2 font-normal text-white/40">|</span> <span className="font-semibold text-white/80">{t.footer.tagline}</span></p>
        <nav className="flex flex-wrap justify-center gap-5 font-semibold text-white/85">
          <Link href="/courses" className="hover:text-brand-400">{t.nav.courses}</Link>
          <Link href="/news" className="hover:text-brand-400">{t.nav.news}</Link>
          <Link href="/booking" className="hover:text-brand-400">{t.nav.bookNow}</Link>
          <Link href="/admin/bookings" className="hover:text-brand-400">الحجوزات</Link>
        </nav>
        <p className="text-white/80">{t.footer.learn}</p>
      </div>
      <div className="border-t border-white/10 py-3 text-center text-xs text-white/50">© {new Date().getFullYear()} MindForge — {t.footer.tagline}</div>
    </footer>
  );
}
