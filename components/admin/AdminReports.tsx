"use client";
/**
 * 📋 تقارير تقدم الطلاب في الأدمن: كل التقارير من كل المدرسين والكورسات،
 * سجل تقدم كل طالب شهر بشهر — قراءة بس، السجلات القديمة ثابتة ما بتتعدلش.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchStudents, fetchTeacherReports, fetchTeachers,
  type Profile, type StudentReport,
} from "@/lib/supabase/portal";

const inputCls = "w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-3 font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100";
const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";
const btnCls = "rounded-full bg-brand-500 px-5 py-2.5 font-extrabold text-white transition hover:bg-brand-600 disabled:opacity-50";
const avg = (r: StudentReport) => (r.skills ?? []).length
  ? (r.skills ?? []).reduce((x, y) => x + y.score, 0) / (r.skills ?? []).length : 0;

export default function AdminReports() {
  const [reports, setReports] = useState<StudentReport[]>([]);
  const [students, setStudents] = useState<Profile[]>([]);
  const [teachers, setTeachers] = useState<Profile[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [monthFilter, setMonthFilter] = useState("");
  const [openKey, setOpenKey] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [r, s, t] = await Promise.allSettled([
      fetchTeacherReports(), fetchStudents(), fetchTeachers(),
    ]);
    if (r.status === "fulfilled") { setReports(r.value); setError(""); }
    else setError("⚠️ تقارير الطلاب لسه مش مفعلة: شغل ملف supabase/portal-update-10.sql مرة واحدة في Supabase SQL Editor، وبعدين حدّث الصفحة.");
    if (s.status === "fulfilled") setStudents(s.value);
    if (t.status === "fulfilled") setTeachers(t.value);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const nameOf = (id: string) =>
    students.find((x) => x.id === id)?.name
    || teachers.find((x) => x.id === id)?.name || "—";

  const filtered = useMemo(() => reports.filter((r) => {
    if (monthFilter && r.month !== monthFilter) return false;
    if (!query.trim()) return true;
    const q = query.trim().toLowerCase();
    return [nameOf(r.student_id), nameOf(r.teacher_id), r.course, r.month]
      .some((x) => x.toLowerCase().includes(q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [reports, query, monthFilter, students, teachers]);

  // تجميع: طالب × كورس × مدرس — سجل تقدمه شهر بشهر.
  const groups = useMemo(() => {
    const map = new Map<string, StudentReport[]>();
    for (const r of filtered) {
      const key = `${r.student_id}|${r.course}|${r.teacher_id}`;
      map.set(key, [...(map.get(key) ?? []), r]);
    }
    return [...map.entries()].map(([key, list]) => ({
      key, list: [...list].sort((a, b) => a.month.localeCompare(b.month)),
    }));
  }, [filtered]);


  return (
    <div className="space-y-5">
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">📋 تقارير تقدم الطلاب</h2>
        <p className="mt-1 font-medium text-navy-700/85">
          كل التقارير الشهرية من كل المدرسين وكل الكورسات، وسجل تقدم كل طالب شهر بشهر.
          عرض بس: سجلات التقدم القديمة ثابتة ومحفوظة زي ما اتنشرت، ما بتتعدلش من هنا.
        </p>
        {error && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 font-semibold text-amber-700">{error}</p>}
        {notice && <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-700">{notice}</p>}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input className={inputCls} placeholder="ابحث باسم الطالب أو المدرس أو الكورس…"
            value={query} onChange={(e) => setQuery(e.target.value)} />
          <input className={inputCls} type="month" value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)} />
        </div>
        <button type="button" className={`${btnCls} mt-4`} disabled={!filtered.length}
          onClick={() => {
            const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
            const rows = [
              ["الطالب", "الكورس", "المدرس", "الشهر", "المستوى", "من مستويات", "متوسط المهارات", "المهارات", "نقاط القوة", "هنشتغل على", "تقدم المشروع %", "حضور", "من سيشنز", "كلمة المدرس", "الخطوات الجاية", "الحالة"],
              ...filtered.map((r) => [
                nameOf(r.student_id), r.course, nameOf(r.teacher_id), r.month,
                r.level_number, r.total_levels, avg(r).toFixed(2),
                (r.skills ?? []).map((x) => `${x.name}: ${x.score}/5`).join(" | "),
                r.strengths, r.improve, r.project_progress,
                r.attendance_present, r.attendance_total, r.comment, r.next_steps,
                r.published ? "منشور" : "مسودة",
              ]),
            ];
            const csv = "\uFEFF" + rows.map((row) => row.map(esc).join(",")).join("\n");
            const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
            const a = document.createElement("a");
            a.href = url; a.download = `mindivora-progress-reports${monthFilter ? `-${monthFilter}` : ""}.csv`;
            a.click(); URL.revokeObjectURL(url);
          }}>
          ⬇️ تصدير Excel / CSV
        </button>
        <p className="mt-3 font-bold text-navy-700/80">
          {filtered.length} تقرير · {filtered.filter((r) => r.published).length} منشور ·
          {" "}{filtered.filter((r) => !r.published).length} مسودة
        </p>
      </section>

      {groups.length === 0 && !error && (
        <section className={cardCls}>
          <p className="font-medium text-navy-700/85">لسه ما فيش تقارير. أول ما مدرس ينشر تقرير طالب هيظهر هنا.</p>
        </section>
      )}

      {groups.map(({ key, list }) => {
        const first = list[0]; const last = list[list.length - 1];
        return (
          <section key={key} className={cardCls}>
            <button type="button" className="flex w-full flex-wrap items-center justify-between gap-2 text-start"
              onClick={() => setOpenKey(openKey === key ? null : key)}>
              <h3 className="text-lg font-extrabold text-navy-900">
                🎓 {nameOf(first.student_id)}
                <span className="font-bold text-navy-700/75"> · 📚 {first.course} · 👨‍🏫 {nameOf(first.teacher_id)}</span>
              </h3>
              <span className="rounded-full bg-brand-50 px-4 py-1.5 font-extrabold text-brand-700 ring-1 ring-brand-100">
                مستوى {last.level_number} من {last.total_levels} · 📈 شوف التطور {openKey === key ? "▲" : "▼"}
              </span>
            </button>
            {(openKey === key || groups.length === 1) && (<>
            {/* منحنى تطور المهارات شهر بشهر */}
            <div className="mt-4 flex items-end gap-3" dir="ltr">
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
            {/* تطور كل مهارة لوحدها شهر بشهر */}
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
            {list.length > 1 && (
              <p className="mt-3 font-bold text-navy-800">
                📈 التطور: المهارات {avg(first).toFixed(1)}★ ← {avg(last).toFixed(1)}★ ·
                المشروع {first.project_progress}% ← {last.project_progress}% ·
                المستوى {first.level_number} ← {last.level_number}
              </p>
            )}
            <ul className="mt-4 divide-y divide-navy-100/70">
              {[...list].reverse().map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <span className="font-semibold text-navy-800">
                    <b dir="ltr">{r.month}</b> · مستوى {r.level_number}/{r.total_levels} ·
                    ⭐ {avg(r).toFixed(1)}/5 · 🚀 مشروع {r.project_progress}% ·
                    ✅ حضور {r.attendance_present}/{r.attendance_total}
                  </span>
                  <span className="flex items-center gap-2">
                    <span className={`rounded-full px-3 py-1 text-sm font-extrabold ring-1 ${r.published
                      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                      : "bg-amber-50 text-amber-700 ring-amber-200"}`}>
                      {r.published ? "منشور ✅" : "مسودة 📝"}
                    </span>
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
