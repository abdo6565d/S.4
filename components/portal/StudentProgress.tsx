"use client";
/**
 * 📈 تطور الطالب: صفحة مستقلة لتطور كل طالب في كورسه شهر بشهر —
 * منحنى مهارات، تطور كل مهارة لوحدها، رحلة المستويات، وسجل الشهور.
 * بتتستخدم عند المدرس والطالب والأدمن (قراءة بس، السجلات ثابتة).
 */
import { useMemo, useState } from "react";
import type { StudentReport } from "@/lib/supabase/portal";

const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";
const avg = (r: StudentReport) => (r.skills ?? []).length
  ? (r.skills ?? []).reduce((x, y) => x + y.score, 0) / (r.skills ?? []).length : 0;

export default function StudentProgress({ reports, studentNameOf, teacherNameOf, emptyText }: {
  reports: StudentReport[];
  studentNameOf: (id: string) => string;
  teacherNameOf: (id: string) => string;
  emptyText?: string;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const groups = useMemo(() => {
    const map = new Map<string, StudentReport[]>();
    for (const r of reports) {
      const key = `${r.student_id}|${r.course}|${r.teacher_id}`;
      map.set(key, [...(map.get(key) ?? []), r]);
    }
    return [...map.entries()].map(([key, list]) => ({
      key, list: [...list].sort((a, b) => a.month.localeCompare(b.month)),
    }));
  }, [reports]);

  if (!groups.length) {
    return (
      <section className={cardCls}>
        <p className="font-medium text-navy-700/85">
          {emptyText ?? "لسه ما فيش تقارير منشورة، فتطور الطالب شهر بشهر هيظهر هنا أول ما أول تقرير يتنشر 📈"}
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-5">
      {groups.map(({ key, list }) => {
        const first = list[0]; const last = list[list.length - 1];
        const open = openKey === key || groups.length === 1;
        return (
          <section key={key} className={cardCls}>
            <button type="button" className="flex w-full flex-wrap items-center justify-between gap-2 text-start"
              onClick={() => setOpenKey(open && groups.length > 1 ? null : key)}>
              <h3 className="text-lg font-extrabold text-navy-900">
                🎓 {studentNameOf(first.student_id)}
                <span className="font-bold text-navy-700/75"> · 📚 {first.course} · 👨‍🏫 {teacherNameOf(first.teacher_id)}</span>
              </h3>
              <span className="rounded-full bg-brand-50 px-4 py-1.5 font-extrabold text-brand-700 ring-1 ring-brand-100">
                مستوى {last.level_number} من {last.total_levels} · 📈 شوف التطور {open ? "▲" : "▼"}
              </span>
            </button>
            {open && (<>
              {/* رحلة المستويات لآخر تقرير */}
              <div className="mt-5 rounded-2xl bg-navy-900 p-5 text-white">
                <div className="flex items-start justify-between gap-1" dir="ltr">
                  {Array.from({ length: last.total_levels }, (_, i) => i + 1).map((lv) => {
                    const done = lv < last.level_number;
                    const current = lv === last.level_number;
                    return (
                      <div key={lv} className="flex flex-1 flex-col items-center text-center">
                        <span className={`flex h-11 w-11 items-center justify-center rounded-full font-extrabold ring-4 ${
                          done ? "bg-emerald-500 text-white ring-emerald-300/50"
                          : current ? "animate-pulse bg-brand-500 text-white ring-brand-300"
                          : "bg-white/15 text-white/70 ring-white/20"}`}>
                          {done ? "✓" : current ? "📍" : lv === last.total_levels ? "👑" : "🔒"}
                        </span>
                        <span className="mt-1.5 text-xs font-extrabold" dir="rtl">
                          {current ? "أنت هنا" : `مستوى ${lv}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
                {list.length > 1 && (
                  <p className="mt-4 font-bold text-brand-100">
                    📈 التطور من {first.month} لـ{last.month}: المهارات {avg(first).toFixed(1)}★ ← {avg(last).toFixed(1)}★
                    {" "}· المشروع {first.project_progress}% ← {last.project_progress}%
                    {" "}· المستوى {first.level_number} ← {last.level_number}
                  </p>
                )}
              </div>
              {/* منحنى تطور المهارات شهر بشهر */}
              <div className="mt-5 flex items-end gap-3" dir="ltr">
                {list.map((r) => (
                  <div key={r.id} className="flex flex-1 flex-col items-center gap-1">
                    <span className="text-xs font-extrabold text-brand-600">{avg(r).toFixed(1)}★</span>
                    <div className="flex h-24 w-full items-end overflow-hidden rounded-t-xl bg-navy-50">
                      <div className="w-full bg-brand-500" style={{ height: `${(avg(r) / 5) * 100}%` }} />
                    </div>
                    <span className="text-xs font-bold text-navy-700">{r.month}</span>
                  </div>
                ))}
              </div>
              {/* تطور كل مهارة لوحدها */}
              <div className="mt-4 space-y-2">
                {[...new Set(list.flatMap((r) => (r.skills ?? []).map((x) => x.name)))].map((skill) => {
                  const scores = list.map((r) => (r.skills ?? []).find((x) => x.name === skill)?.score ?? 0);
                  const delta = scores[scores.length - 1] - scores[0];
                  return (
                    <div key={skill} className="flex items-center gap-3">
                      <span className="w-44 shrink-0 font-bold text-navy-800">{skill}</span>
                      <span className="flex flex-1 items-end gap-1" dir="ltr">
                        {scores.map((sc, i) => (
                          <span key={i} title={`${list[i].month}: ${sc}/5`}
                            className="flex-1 rounded-t bg-brand-400" style={{ height: `${6 + sc * 6}px` }} />
                        ))}
                      </span>
                      <span className={`w-24 shrink-0 font-extrabold ${delta > 0 ? "text-emerald-600" : delta < 0 ? "text-red-500" : "text-navy-700/70"}`}>
                        {scores[0]}★ ← {scores[scores.length - 1]}★ {delta > 0 ? "📈 بيزيد" : delta < 0 ? "📉 نزل" : "ثابت"}
                      </span>
                    </div>
                  );
                })}
              </div>
              <ul className="mt-4 divide-y divide-navy-100/70">
                {[...list].reverse().map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                    <span className="font-semibold text-navy-800">
                      <b dir="ltr">{r.month}</b> · مستوى {r.level_number}/{r.total_levels} ·
                      ⭐ {avg(r).toFixed(1)}/5 · 🚀 مشروع {r.project_progress}% ·
                      ✅ حضور {r.attendance_present}/{r.attendance_total}
                    </span>
                    <span className={`rounded-full px-3 py-1 text-sm font-extrabold ring-1 ${r.published
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-amber-50 text-amber-700 ring-amber-200"}`}>
                      {r.published ? "منشور ✅" : "مسودة 📝"}
                    </span>
                  </li>
                ))}
              </ul>
            </>)}
          </section>
        );
      })}
    </div>
  );
}
