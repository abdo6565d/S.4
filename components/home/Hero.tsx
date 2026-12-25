"use client";
import Image from "next/image";
import { asset } from "@/lib/asset";
import Link from "next/link";
import { motion } from "framer-motion";
import { useApp } from "@/components/providers/AppProviders";

export default function Hero() {
  const { t } = useApp();
  const chips = [
    { icon: "🦾", label: t.hero.build, sub: t.hero.buildSub, cls: "bg-gradient-to-br from-navy-700 to-navy-900", pos: "-top-6 start-2 -rotate-3", delay: "0s" },
    { icon: "🎮", label: t.hero.code, sub: t.hero.codeSub, cls: "bg-gradient-to-br from-violet-500 to-purple-700", pos: "-top-10 end-4 rotate-2", delay: ".6s" },
    { icon: "🧊", label: t.hero.design, sub: t.hero.designSub, cls: "bg-gradient-to-br from-teal-400 to-teal-600", pos: "top-24 -end-2 rotate-1 sm:top-32", delay: "1.1s" },
  ];
  return (
    <section className="relative overflow-hidden bg-white sm:bg-[linear-gradient(180deg,#f4f9ff_0%,#ffffff_78%)]">
      {/* circuit / gear doodles */}
      <div aria-hidden className="pointer-events-none absolute -start-6 top-24 hidden select-none text-[120px] leading-none text-navy-100/70 lg:block">⚙</div>
      <div aria-hidden className="dots-bg pointer-events-none absolute start-[42%] top-10 hidden h-24 w-24 opacity-60 lg:block" />
      <div aria-hidden className="dots-navy pointer-events-none absolute bottom-16 start-6 hidden h-28 w-36 opacity-70 lg:block" />
      <div aria-hidden className="pointer-events-none absolute -end-16 top-40 hidden h-72 w-72 rounded-full border-[26px] border-brand-100/80 lg:block" />
      <div className="relative mx-auto grid max-w-[1400px] items-center gap-10 px-6 pb-16 pt-10 sm:px-10 lg:grid-cols-[1.08fr_.92fr] lg:pb-20 lg:pt-14">
        <div>
          <motion.h1 initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.08 }}
            className="text-[44px] font-extrabold leading-[1.12] tracking-tight text-navy-900 sm:text-6xl xl:text-[66px]">
            {t.hero.title1}<br />
            <span className="swoosh text-brand-500">{t.hero.title2}</span>
          </motion.h1>
          <motion.p initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.18 }}
            className="mt-7 max-w-xl text-xl leading-relaxed text-navy-800/85">{t.hero.subtitle}</motion.p>
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.28 }}
            className="mt-9 flex flex-col items-stretch gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link href="/courses" className="inline-flex items-center justify-center sm:justify-start gap-3 rounded-full bg-brand-500 px-8 py-4 text-lg font-bold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-brand-600">
              {t.hero.explore} <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/25">→</span>
            </Link>
            <Link href="/booking" className="inline-flex items-center justify-center sm:justify-start gap-3 rounded-full border-2 border-navy-900 bg-white px-8 py-4 text-lg font-bold text-navy-900 transition hover:bg-navy-50">
              {t.hero.bookLevel} <span aria-hidden>📅</span>
            </Link>
            <Link href="/booking?type=trial" className="inline-flex items-center justify-center sm:justify-start gap-2 rounded-full bg-emerald-500 px-6 py-4 font-bold text-white shadow-card transition hover:-translate-y-0.5 hover:bg-emerald-600">
              🎁 {t.trial.cta}
            </Link>
          </motion.div>
        </div>

        <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
          className="relative mx-auto w-full max-w-[680px]">
          <div aria-hidden className="absolute -inset-3 blob-photo bg-gradient-to-br from-navy-50 via-white to-brand-50" />
          <Image src={asset("/images/hero-kids.jpg")} alt="Mindivora students building a robot, coding a game and designing in 3D"
            width={1050} height={515} priority
            className="blob-photo relative aspect-[2/1.18] w-full object-cover shadow-card" />
          {chips.map((chip) => (
            <div key={chip.label} style={{ animationDelay: chip.delay }}
              className={`glossy anim-floaty absolute z-10 flex items-center gap-3 rounded-2xl px-3 py-2 text-white sm:px-4 sm:py-3 ${chip.cls} ${chip.pos}`}>
              <span className="text-2xl sm:text-3xl" aria-hidden>{chip.icon}</span>
              <span><strong className="block text-base leading-tight sm:text-lg">{chip.label}</strong>
              <small className="font-semibold text-white/85">{chip.sub}</small></span>
            </div>
          ))}
          <span aria-hidden className="anim-spin-slow absolute -bottom-4 start-8 hidden text-5xl text-navy-100 sm:block">⚙</span>
          <span aria-hidden className="absolute -bottom-2 end-10 text-3xl text-brand-400">✦</span>
        </motion.div>
      </div>
    </section>
  );
}
