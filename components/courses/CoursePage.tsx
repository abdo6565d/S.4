"use client";
import Image from "next/image";
import { asset } from "@/lib/asset";
import Link from "next/link";
import { motion } from "framer-motion";
import { useState } from "react";
import { useApp } from "@/components/providers/AppProviders";
import { useStore } from "@/lib/services/content";
import { courseBySlug } from "@/data/courses";
import { CourseAnimation } from "@/components/animations/CourseAnimations";
import { PriceLabel } from "@/components/ui/Price";
import ScrollReveal from "@/components/animations/ScrollReveal";

const HERO_PHOTO: Record<string, string> = {
  robotics: "/images/robotics-hero.jpg",
  "game-development": "/images/levels/game-development/hero.webp",
  "mobile-development": "/images/levels/mobile-development/hero.webp",
  "web-development": "/images/levels/web-development/hero.webp",
  "3d-design": "/images/levels/3d-design/hero.webp",
};
const LEVEL_COUNTS: Record<string, number> = {
  "game-development": 6,
  "mobile-development": 6,
  "web-development": 12,
  "3d-design": 11,
};
const GAIN_PHOTO: Record<string, string> = {
  robotics: "/images/robotics-hero.jpg",
  "game-development": "/images/levels/game-development/level-6.webp",
  "mobile-development": "/images/levels/mobile-development/level-6.webp",
  "web-development": "/images/levels/web-development/level-12.webp",
  "3d-design": "/images/levels/3d-design/level-11.webp",
};
function levelPhoto(slug: string, i: number) {
  if (slug === "robotics" && i < 5) return `/images/robotics-level-${i + 1}.jpg`;
  if (LEVEL_COUNTS[slug] && i < LEVEL_COUNTS[slug]) return `/images/levels/${slug}/level-${i + 1}.webp`;
  return HERO_PHOTO[slug];
}

export default function CoursePage({ slug }: { slug: string }) {
  const { t, lang } = useApp();
  const { store } = useStore();
  const [activeTrack, setActiveTrack] = useState(0);
  const course = store.courses.find((c) => c.slug === slug) ?? courseBySlug(slug);
  if (!course) return <div className="mx-auto max-w-3xl px-6 py-24 text-center text-xl font-bold">Course not found.</div>;
  const s = store.settings;
  const tracks = [...new Set(course.levels.map((l) => l.track).filter(Boolean))] as string[];
  const shownLevels = tracks.length > 1
    ? course.levels.map((level, i) => ({ level, i })).filter(({ level }) => level.track === tracks[activeTrack])
    : course.levels.map((level, i) => ({ level, i }));
  const heroPhoto = HERO_PHOTO[course.slug];
  const stats = [
    { icon: "👤", big: `${t.courses.ages} ${course.ages}`, small: t.courses.forStudents },
    { icon: "🧩", big: `${course.levels.length} ${t.courses.levels}`, small: t.courses.progressive },
    { icon: "🕐", big: `${s.sessions_per_level} ${t.courses.sessionsWeek}`, small: `${Math.round(s.sessions_per_level / s.sessions_per_week)} ${t.courses.weeks} · ${t.delivery.online}` },
  ];

  return (
    <main>
      <section className="relative overflow-hidden bg-[linear-gradient(100deg,#eef6ff_0%,#ffffff_55%,#eaf4ff_100%)]">
        <div aria-hidden className="pointer-events-none absolute end-[38%] top-6 hidden select-none text-[150px] leading-none text-navy-100/60 lg:block">⚙</div>
        <div aria-hidden className="dots-navy pointer-events-none absolute bottom-8 start-8 hidden h-24 w-32 opacity-60 lg:block" />
        <div className="relative mx-auto grid max-w-[1400px] items-center gap-10 px-6 py-12 sm:px-10 lg:grid-cols-[1.05fr_1fr] lg:py-16">
          <div>
            <motion.h1 initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}
              className="text-5xl font-extrabold leading-[1.12] tracking-tight text-navy-900 sm:text-6xl xl:text-[72px]">
              {course.title} <span className="swoosh">{t.courses.journey}</span>
            </motion.h1>
            <p className="mt-6 max-w-xl text-[22px] leading-relaxed text-navy-800/90">{lang === "ar" ? course.tagline_ar : course.tagline}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              {stats.map((chip) => (
                <span key={chip.big} className="card-demo flex items-center gap-3 rounded-2xl bg-white px-4 py-3">
                  <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-500 text-xl text-white">{chip.icon}</span>
                  <span><strong className="block leading-tight text-navy-900">{chip.big}</strong>
                  <small className="font-semibold text-navy-700/75">{chip.small}</small></span>
                </span>
              ))}
              <span className="card-demo flex items-center gap-2 rounded-2xl bg-navy-900 px-4 py-3 font-extrabold text-white">🏷 <PriceLabel /></span>
            </div>
            <div className="mt-9 flex flex-wrap gap-4">
              <Link href={`/booking?course=${course.slug}`} className="rounded-full bg-brand-500 px-8 py-4 font-bold text-white shadow-glow transition hover:-translate-y-0.5 hover:bg-brand-600">
                {t.courses.startJourney} →
              </Link>
              <Link href="#roadmap" className="rounded-full border-2 border-navy-900 bg-white px-8 py-4 font-bold text-navy-900 transition hover:bg-navy-50">
                ⬇ {t.courses.viewLevels}
              </Link>
              <Link href={`/booking?type=trial&course=${course.slug}`} className="rounded-full bg-emerald-500 px-7 py-4 font-bold text-white transition hover:-translate-y-0.5 hover:bg-emerald-600">
                🎁 {t.trial.cta}
              </Link>
            </div>
          </div>
          <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            className="relative">
            {heroPhoto
              ? <Image src={asset(heroPhoto)} alt={course.title} width={1100} height={560} priority
                  className="blob-photo-2 aspect-[2/1.25] w-full object-cover shadow-card" />
              : <div className={`h-80 rounded-[2rem] bg-gradient-to-br ${course.color} p-5 shadow-card sm:h-96`}><div className="h-full rounded-3xl bg-white/95 p-4"><CourseAnimation kind={course.animation} /></div></div>}
            <div className="card-demo absolute -bottom-5 start-6 flex items-center gap-3 rounded-2xl bg-white px-5 py-3.5">
              <span className="text-3xl" aria-hidden>📊</span>
              <span>
                <strong className="block leading-tight text-navy-900">{t.courses.buildCodeCreate}</strong>
                <small className="font-semibold text-navy-700/75">{t.courses.handsOnEvery}</small>
                <span className="mt-1.5 flex gap-1" aria-hidden>
                  <i className="h-1.5 w-10 rounded-full bg-brand-500" /><i className="h-1.5 w-6 rounded-full bg-navy-100" /><i className="h-1.5 w-6 rounded-full bg-navy-100" /><i className="h-1.5 w-6 rounded-full bg-navy-100" />
                </span>
              </span>
            </div>
          </motion.div>
        </div>
      </section>

      <section id="roadmap" className="mx-auto max-w-[1400px] px-6 py-16 sm:px-10">
        <div className="grid gap-10 xl:grid-cols-[1fr_330px]">
          <div>
            <p className="text-sm font-extrabold tracking-[.2em] text-brand-600">{t.courses.roadmap}</p>
            <div className="mt-2 flex flex-wrap items-end gap-x-10 gap-y-3">
              <h2 className="swoosh text-3xl font-extrabold text-navy-900 sm:text-4xl">
                {course.levels.length} {t.courses.levels}. {t.courses.roadmapTitle}
              </h2>
              <p className="max-w-md pb-1 text-navy-700/85">{t.courses.roadmapSub}</p>
              <span className="ms-auto hidden items-center gap-2 pb-1 font-bold text-navy-800 lg:flex">
                <span className="h-1 w-10 rounded-full bg-brand-500" /> {t.courses.learningPath} <span aria-hidden>›</span>
              </span>
            </div>

            {tracks.length > 1 && (
              <div className="mt-10">
                <p className="mb-3 font-extrabold text-navy-900">👨‍👧 {t.courses.chooseCategory}</p>
                <div className="flex flex-wrap gap-3" role="tablist">
                  {tracks.map((track, ti) => {
                    const sample = course.levels.find((l) => l.track === track);
                    const label = lang === "ar" && sample?.track_ar ? sample.track_ar : track;
                    const [categoryName, ageRange] = label.split("·").map((part) => part.trim());
                    const count = course.levels.filter((l) => l.track === track).length;
                    return (
                      <button key={track} role="tab" aria-selected={ti === activeTrack} onClick={() => setActiveTrack(ti)}
                        className={`rounded-2xl px-5 py-3.5 text-start font-extrabold ring-1 transition ${ti === activeTrack
                          ? "bg-brand-500 text-white shadow-glow ring-brand-500"
                          : "bg-white text-navy-800 ring-navy-100 hover:ring-brand-400"}`}>
                        <span className="block">{categoryName}</span>
                        {ageRange && (
                          <span className={`mt-0.5 block text-[13px] font-medium leading-snug ${ti === activeTrack ? "text-white/75" : "text-navy-700/60"}`}>{ageRange}</span>
                        )}
                        <span className={`block text-xs font-bold ${ti === activeTrack ? "text-white/85" : "text-navy-700/70"}`}>{count} {t.courses.categoryLevels}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="relative mt-14">
              {/* glowing dotted learning path */}
              <svg aria-hidden className="path-glow pointer-events-none absolute inset-x-0 top-16 z-0 hidden h-24 w-full lg:block" viewBox="0 0 1000 100" preserveAspectRatio="none">
                <path d="M0,55 C120,10 220,95 340,50 S560,5 680,55 S900,95 1000,45" fill="none" stroke="#ff8a3d" strokeWidth="5" strokeLinecap="round" strokeDasharray="1 14" />
              </svg>
              <div className={`relative z-10 grid gap-5 sm:grid-cols-2 ${course.levels.length <= 5 ? "lg:grid-cols-3 2xl:grid-cols-5" : "lg:grid-cols-3"}`}>
                {shownLevels.map(({ level, i }, shownIdx) => {
                  const photo = levelPhoto(course.slug, i);
                  const last = shownIdx === shownLevels.length - 1;
                  return (
                    <ScrollReveal key={`${level.title}-${i}`} delay={(i % 5) * 0.08}>
                      <article className="group card-demo relative flex h-full flex-col overflow-hidden rounded-[1.4rem] bg-white ring-1 ring-navy-100/60 transition hover:-translate-y-2 hover:shadow-glow">
                        <span className="absolute start-1/2 top-3 z-10 flex h-11 w-11 -translate-x-1/2 items-center justify-center rounded-full bg-navy-900 text-lg font-extrabold text-white ring-4 ring-white transition group-hover:bg-brand-500 rtl:translate-x-1/2">
                          {shownIdx + 1}
                        </span>
                        {photo
                          ? <Image src={asset(photo)} alt={level.title} width={520} height={360} className="h-40 w-full object-cover transition duration-700 group-hover:scale-105" />
                          : <div className={`h-40 bg-gradient-to-br ${course.color}`} />}
                        <div className="flex flex-1 flex-col p-5">
                          {level.track && <p className="mb-1 text-[11px] font-extrabold uppercase tracking-wide text-brand-600">{lang === "ar" && level.track_ar ? level.track_ar : level.track}</p>}
                          <p className="text-sm font-extrabold text-brand-600">Level {shownIdx + 1}</p>
                          <h3 className="mt-1 text-[17px] font-extrabold leading-snug text-navy-900">{level.title}</h3>
                          <p className="mt-2 flex-1 text-sm leading-relaxed text-navy-700/85">
                            {lang === "ar" && level.description_ar ? level.description_ar : level.description}
                          </p>
                          <p className="mt-4 text-[11px] font-extrabold tracking-widest text-brand-600">🏆 {t.courses.finalProject}</p>
                          <p className="font-bold leading-relaxed text-navy-900">{lang === "ar" && level.final_project_ar ? level.final_project_ar : level.final_project}</p>
                          <p className="peach mt-4 rounded-xl py-2.5 text-center text-[17px] font-extrabold text-navy-900"><PriceLabel /></p>
                          <Link href={`/booking?course=${course.slug}&level=${encodeURIComponent(level.title)}`}
                            className={`mt-3 rounded-full py-2.5 text-center font-bold transition ${last
                              ? "bg-brand-500 text-white shadow-glow hover:bg-brand-600"
                              : "border-2 border-brand-500 text-brand-600 hover:bg-brand-500 hover:text-white"}`}>
                            {t.courses.bookThisLevel} →
                          </Link>
                        </div>
                      </article>
                    </ScrollReveal>
                  );
                })}
              </div>
            </div>
          </div>

          <ScrollReveal>
            <aside className="relative overflow-hidden rounded-[1.6rem] bg-navy-900 p-7 text-white shadow-card">
              <span aria-hidden className="absolute -end-8 -top-8 select-none text-[130px] leading-none text-white/5">⚙</span>
              <div className="relative">
                <span className="flex h-14 w-14 items-center justify-center rounded-full ring-2 ring-white/30 text-3xl">👨‍👧</span>
                <h3 className="mt-4 text-[28px] font-extrabold leading-tight">{t.courses.whatGain}</h3>
                <p className="mt-2 text-white/75">{lang === "ar" ? course.tagline_ar : course.tagline}</p>
                <ul className="mt-6 space-y-5">
                  {[[t.courses.gain1, t.courses.gain1Sub], [t.courses.gain2, t.courses.gain2Sub],
[t.courses.gain4, t.courses.gain4Sub]].map(([a, b]) => (
                    <li key={a} className="flex gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-500 font-bold">✓</span>
                      <span><strong className="block">{a}</strong><span className="text-sm text-white/70">{b}</span></span>
                    </li>
                  ))}
                </ul>
                <Image src={asset(GAIN_PHOTO[course.slug] ?? "/images/gain-photo.jpg")} alt={course.title} width={900} height={600} className="mt-7 h-40 w-full rounded-2xl object-cover" />
                <p className="mt-3 font-bold leading-snug">{t.courses.learnByDoing}</p>
                <Link href={`/booking?type=trial&course=${course.slug}`}
                  className="mt-6 block rounded-full border-2 border-white/70 py-3.5 text-center font-bold transition hover:bg-brand-500 hover:border-brand-500">
                  🎁 {t.trial.cta} →
                </Link>
              </div>
            </aside>
          </ScrollReveal>
        </div>
      </section>
    </main>
  );
}
