"use client";
import Image from "next/image";
import { asset } from "@/lib/asset";
import Link from "next/link";
import { motion } from "framer-motion";
import { useApp } from "@/components/providers/AppProviders";
import { useStore } from "@/lib/services/content";
import { CourseAnimation } from "@/components/animations/CourseAnimations";
import { PriceLabel } from "@/components/ui/Price";
import type { Course } from "@/lib/types";

const PHOTOS: Record<string, string> = {
  robotics: "/images/course-robotics.jpg",
  "game-development": "/images/levels/game-development/hero.webp",
  "mobile-development": "/images/levels/mobile-development/hero.webp",
  "web-development": "/images/levels/web-development/hero.webp",
  "3d-design": "/images/levels/3d-design/hero.webp",
};
const BUTTON: Record<string, string> = {
  robotics: "bg-navy-900 hover:bg-navy-700",
  "game-development": "bg-violet-600 hover:bg-violet-700",
  "mobile-development": "bg-sky-600 hover:bg-sky-700",
  "web-development": "bg-cyan-500 hover:bg-cyan-600",
  "3d-design": "bg-brand-500 hover:bg-brand-600",
};
const ICON: Record<string, string> = {
  robotics: "🦾", "game-development": "🎮", "mobile-development": "📱",
  "web-development": "</>", "3d-design": "🧊",
};

export function CourseCard({ course, index = 0 }: { course: Course; index?: number }) {
  const { t, lang } = useApp();
  const { store } = useStore();
  const s = store.settings;
  const photo = PHOTOS[course.slug];
  return (
    <motion.article
      initial={{ opacity: 0, y: 44 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 0.25 }} transition={{ duration: 0.55, delay: index * 0.08 }}
      whileHover={{ y: -8 }}
      className="group card-demo flex flex-col overflow-hidden rounded-[1.4rem] bg-white ring-1 ring-navy-100/60 transition-shadow hover:shadow-glow">
      <div className="relative h-40 overflow-hidden">
        {photo
          ? <Image src={asset(photo)} alt={course.title} width={640} height={270} className="h-full w-full object-cover transition duration-700 group-hover:scale-110" />
          : <div className={`h-full bg-gradient-to-br ${course.color} p-3`}><div className="h-full rounded-2xl bg-white/95 p-2"><CourseAnimation kind={course.animation} /></div></div>}
        <span aria-hidden className="absolute start-3 top-3 flex h-11 w-11 items-center justify-center rounded-full bg-navy-900/35 text-lg font-extrabold text-white ring-2 ring-white/80 backdrop-blur-sm">
          {ICON[course.slug] ?? "⚙"}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-[17px] font-extrabold leading-snug text-navy-900">
          {course.title} <span className="whitespace-nowrap">— {course.levels.some((l) => l.track) ? `${t.courses.ages} ${course.ages}` : `${course.levels.length} ${t.courses.levels}`}</span>
        </h3>
        <p className="mt-2 text-sm font-semibold text-navy-800">🕐 {s.sessions_per_level} {t.courses.sessionsWeek}</p>
        <p className="mt-1 text-sm text-navy-700/85">{t.courses.ages} {course.ages} · {lang === "ar" ? course.tagline_ar : course.tagline}</p>
        <p className="mt-2.5 font-extrabold text-navy-900">🏷 <PriceLabel /></p>
        <Link href={`/courses/${course.slug}`}
          className={`mt-4 rounded-full py-3 text-center font-bold text-white transition ${BUTTON[course.slug] ?? "bg-navy-900 hover:bg-brand-500"}`}>
          {t.courses.viewLevels} <span aria-hidden>→</span>
        </Link>
      </div>
    </motion.article>
  );
}

export default function CourseGrid({ showTitle = true }: { showTitle?: boolean }) {
  const { t } = useApp();
  const { store } = useStore();
  const courses = [...store.courses].filter((c) => c.active).sort((a, b) => a.sort_order - b.sort_order);
  return (
    <section id="courses" className="relative overflow-hidden bg-[linear-gradient(180deg,#ffffff,#f6faff_55%,#ffffff)] py-16">
      <div aria-hidden className="pointer-events-none absolute -start-40 top-10 h-96 w-96 rounded-full border-[42px] border-navy-50" />
      <div className="relative mx-auto max-w-[1400px] px-6 sm:px-10">
        {showTitle && (
          <div className="mb-10 text-center">
            <span className="inline-block rounded-full bg-brand-50 px-4 py-1.5 text-xs font-extrabold tracking-[.18em] text-brand-600 ring-1 ring-brand-100">{t.courses.ourCourses}</span>
            <div className="mt-4 flex flex-wrap items-end justify-center gap-x-8 gap-y-2">
              <h2 className="swoosh text-4xl font-extrabold text-navy-900 sm:text-[42px]">{t.courses.choosePath}</h2>
              <p className="pb-1.5 text-lg text-navy-800/85">{t.courses.chooseSub}</p>
            </div>
            <div className="mt-3 text-end">
              <Link href="/courses" className="font-extrabold text-brand-600 hover:underline">{t.courses.viewAll} →</Link>
            </div>
          </div>
        )}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
          {courses.map((c, i) => <CourseCard key={c.slug} course={c} index={i} />)}
        </div>
      </div>
    </section>
  );
}
