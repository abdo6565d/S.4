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
import StudentProgress from "@/components/portal/StudentProgress";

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

  return (
    <div className="space-y-5">
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">📈 تطور الطالب — تقارير تقدم الطلاب</h2>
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

      <StudentProgress reports={filtered}
        studentNameOf={(id) => nameOf(id)}
        teacherNameOf={(id) => nameOf(id)}
        emptyText="لسه ما فيش تقارير. أول ما مدرس ينشر تقرير طالب هيظهر تطوره هنا." />
    </div>
  );
}
