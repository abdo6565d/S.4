"use client";
import Image from "next/image";
import Link from "next/link";
import { asset } from "@/lib/asset";
import { COURSES } from "@/data/courses";
import { useApp } from "@/components/providers/AppProviders";
export default function Footer() {
  const { t } = useApp();
  const linkCls = "text-sm font-semibold text-white/80 hover:text-brand-400";
  return (
    <footer className="bg-navy-900 text-white">
      <div className="mx-auto grid max-w-[1200px] gap-10 px-6 py-12 sm:grid-cols-3 sm:px-10">
        <div>
          <Image src={asset("/logo/mindivora-logo-light.png")} alt="Mindivora" width={220} height={132} className="h-20 w-auto" />
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/70">{t.footer.tagline}</p>
        </div>
        <nav aria-label={t.nav.courses} className="flex flex-col items-start gap-2.5">
          <p className="mb-1 text-sm font-extrabold text-white">{t.nav.courses}</p>
          {COURSES.map((c) => (
            <Link key={c.slug} href={`/courses/${c.slug}`} className={linkCls}>{c.title}</Link>
          ))}
        </nav>
        <nav className="flex flex-col items-start gap-2.5">
          <p className="mb-1 text-sm font-extrabold text-white">Mindivora</p>
          <Link href="/about" className={linkCls}>{t.nav.about}</Link>
        </nav>
      </div>
      <div className="border-t border-white/10 px-4 py-4 text-center text-xs text-white/50">
        © {new Date().getFullYear()} Mindivora — {t.footer.tagline}
      </div>
    </footer>
  );
}
