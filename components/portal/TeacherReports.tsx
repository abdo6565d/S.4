"use client";
/**
 * 📋 تقارير الطلاب في بورتال المدرس: تقرير شهري لكل طالب عن كل
 * كورس/جروب المدرس مسؤول عنه (الطالب في أكتر من جروب = تقرير
 * منفصل لكل جروب). الحضور والمستوى وعدد مستويات الكورس جاهزين
 * من البيانات، والمدرس يقيّم وينشر بس.
 */
import { useEffect, useMemo, useState } from "react";
import { COURSES } from "@/data/courses";
import {
  currentMonth, defaultSkillsForCourse, deleteReport, fetchTeacherReports,
  formatTime, groupSchedule, isActiveEnrollment, saveReport,
  type AttendanceRow, type Enrollment, type PortalGroup, type Profile,
  type ReportSkill, type StudentReport,
} from "@/lib/supabase/portal";

const inputCls = "w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-3 font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100";
const btnCls = "rounded-full bg-brand-500 px-6 py-2.5 font-extrabold text-white transition hover:bg-brand-600 disabled:opacity-50";
const ghostCls = "rounded-full bg-white px-4 py-2 font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400";

const STRENGTH_CHIPS = ["سريع الفهم", "بيحب يجرب بنفسه", "منظم في شغله", "بيساعد زمايله", "مبدع في الأفكار"];
const IMPROVE_CHIPS = ["التركيز في التفاصيل", "إنهاء الواجب في وقته", "مراجعة الكود قبل التشغيل", "المشاركة أكتر في السيشن"];

function levelNumberOf(levelLabel: string): number {
  const m = /(\d+)/.exec(levelLabel || "");
  return m ? Math.max(1, Number(m[1])) : 1;
}
function totalLevelsOf(course: string): number {
  const c = COURSES.find((x) => course.toLowerCase().startsWith(x.title.toLowerCase())
    || x.title.toLowerCase().startsWith(course.toLowerCase().split(/\s+/)[0]));
  return c?.levels.length ?? 1;
}

export default function TeacherReports({ profile, groups, enrollments, attendance }: {
  profile: Profile;
  groups: PortalGroup[];
  enrollments: Enrollment[];
  attendance: AttendanceRow[];
}) {
  const [reports, setReports] = useState<StudentReport[]>([]);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState("");
  const [enrollmentId, setEnrollmentId] = useState("");
  const [month, setMonth] = useState(currentMonth());
  const [skills, setSkills] = useState<ReportSkill[]>([]);
  const [strengths, setStrengths] = useState("");
  const [improve, setImprove] = useState("");
  const [projectProgress, setProjectProgress] = useState(50);
  const [projectNote, setProjectNote] = useState("");
  const [comment, setComment] = useState("");
  const [nextSteps, setNextSteps] = useState("");
  const [saving, setSaving] = useState(false);

  const active = useMemo(
    () => enrollments.filter(isActiveEnrollment), [enrollments]);
  const selected = active.find((e) => e.id === enrollmentId) ?? null;
  const groupOf = (e: Enrollment) => groups.find((g) => g.id === e.group_id) ?? e.portal_groups ?? null;
  const existing = reports.find(
    (r) => r.enrollment_id === enrollmentId && r.month === month) ?? null;

  const reload = async () => {
    try { setReports(await fetchTeacherReports()); setLoadError(""); }
    catch {
      setLoadError("⚠️ تقارير الطلاب لسه مش مفعلة: شغل ملف supabase/portal-update-10.sql مرة واحدة في Supabase SQL Editor، وبعدين حدّث الصفحة.");
    }
  };
  useEffect(() => { void reload(); }, []);

  // لما يختار طالب/شهر: لو في تقرير موجود يتحمل للتعديل، وإلا فورم فاضية بمهارات الكورس.
  useEffect(() => {
    if (!selected) { setSkills([]); return; }
    if (existing) {
      setSkills(existing.skills?.length ? existing.skills : defaultSkillsForCourse(existing.course));
      setStrengths(existing.strengths); setImprove(existing.improve);
      setProjectProgress(existing.project_progress); setProjectNote(existing.project_note);
      setComment(existing.comment); setNextSteps(existing.next_steps);
    } else {
      setSkills(defaultSkillsForCourse(groupOf(selected)?.course ?? ""));
      setStrengths(""); setImprove(""); setProjectProgress(50);
      setProjectNote(""); setComment(""); setNextSteps("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrollmentId, month, existing?.id]);

  const monthAttendance = useMemo(() => {
    if (!selected) return { present: 0, total: 0 };
    const rows = attendance.filter(
      (a) => a.enrollment_id === selected.id && a.session_date.startsWith(month));
    return { present: rows.filter((a) => a.present).length, total: rows.length };
  }, [attendance, selected, month]);

  const addChip = (value: string, set: (v: string) => void, chip: string) =>
    set(value.includes(chip) ? value : value ? `${value}، ${chip}` : chip);

  async function save(published: boolean) {
    if (!selected) return;
    const g = groupOf(selected);
    setSaving(true); setNotice("");
    try {
      await saveReport({
        id: existing?.id,
        student_id: selected.student_id, teacher_id: profile.id,
        group_id: selected.group_id, enrollment_id: selected.id,
        course: g?.course ?? "", level_label: g?.level ?? "",
        level_number: levelNumberOf(g?.level ?? ""),
        total_levels: totalLevelsOf(g?.course ?? ""),
        month, skills, strengths, improve,
        project_progress: projectProgress, project_note: projectNote,
        comment, next_steps: nextSteps,
        attendance_present: monthAttendance.present,
        attendance_total: monthAttendance.total,
        published, student_read: published ? (existing?.published ? existing.student_read : false) : false,
      });
      setNotice(published
        ? `اتنشر تقرير ${selected.profiles?.name || "الطالب"} في ${g?.course} ✅ هيشوفه في بورتاله على طول.`
        : "اتحفظ التقرير كمسودة، الطالب مش هيشوفه لحد ما تنشره.");
      await reload();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "الحفظ ما تمش، جرب تاني.");
    } finally { setSaving(false); }
  }

  const prevMonth = (() => {
    const [y, m] = month.split("-").map(Number);
    const d = new Date(y, m - 2, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  })();
  const lastMonthReport = reports.find(
    (r) => r.enrollment_id === enrollmentId && r.month === prevMonth) ?? null;
  const copyLastMonth = () => {
    if (!lastMonthReport) return;
    setSkills(lastMonthReport.skills?.length ? lastMonthReport.skills : skills);
    setStrengths(lastMonthReport.strengths); setImprove(lastMonthReport.improve);
    setProjectProgress(lastMonthReport.project_progress);
    setProjectNote(lastMonthReport.project_note);
    setComment(lastMonthReport.comment); setNextSteps(lastMonthReport.next_steps);
    setNotice(`اتنسخ تقرير الشهر اللي فات (${prevMonth}) — عدّل اللي اتغير بس وانشر ✅`);
  };

  const doneThisMonth = active.filter((e) =>
    reports.some((r) => r.enrollment_id === e.id && r.month === currentMonth() && r.published)).length;

  return (
    <section id="portal-reports" className="scroll-mt-6 rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70">
      <h2 className="text-xl font-extrabold text-navy-900">📋 تقارير الطلاب</h2>
      <p className="mt-1 font-medium text-navy-700/85">
        تقرير شهري لكل طالب عن كل كورس في جروباتك. اختار الطالب والجروب، قيّم مهاراته، وانشر —
        وهيظهر له في بورتاله كرحلة تقدم تفاعلية. نشرت {doneThisMonth} من {active.length} تقرير الشهر ده.
      </p>
      {loadError && <p className="mt-3 rounded-xl bg-amber-50 px-4 py-3 font-semibold text-amber-700">{loadError}</p>}
      {notice && <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-700">{notice}</p>}

      {/* قائمة جاهزة: كل طالب × جروب للشهر، دوس على أي واحد يفتح فورمه جاهزة */}
      <div className="mt-4 flex items-center gap-3">
        <label className="font-extrabold text-navy-900">شهر التقارير:</label>
        <input className={`${inputCls} !w-auto`} type="month" value={month}
          onChange={(e) => setMonth(e.target.value)} />
        <span className="font-bold text-navy-700/80">
          {active.filter((e) => reports.some((r) => r.enrollment_id === e.id && r.month === month && r.published)).length}
          {" "}من {active.length} اتنشروا
        </span>
      </div>
      {/* الليستة متظمة بالجروبات: هيدر كل جروب وتحته طلابه، يشتغل طالب طالب */}
      <div className="mt-3 space-y-4">
        {groups.length === 0 && (
          <p className="rounded-2xl px-4 py-3 font-medium text-navy-700/85 ring-1 ring-navy-100/70">لسه ما فيش جروبات متعينة ليك.</p>
        )}
        {groups.map((g) => {
          const students = active.filter((e) => e.group_id === g.id);
          const done = students.filter((e) =>
            reports.some((r) => r.enrollment_id === e.id && r.month === month && r.published)).length;
          return (
            <div key={g.id} className="overflow-hidden rounded-2xl ring-1 ring-navy-100/70">
              <div className="flex flex-wrap items-center justify-between gap-2 bg-navy-900 px-4 py-3 text-white">
                <span className="font-extrabold">
                  👥 {g.course} · {g.level} · جروب {g.name}
                  <span className="ms-2 font-bold text-brand-100">
                    📅 {groupSchedule(g).map((x) => `${x.day} ${formatTime(x.time)}`).join(" · ") || "لسه ما فيش مواعيد"}
                  </span>
                </span>
                <span className={`rounded-full px-3 py-1 text-sm font-extrabold ${done === students.length && students.length > 0 ? "bg-emerald-500 text-white" : "bg-white/15 text-white"}`}>
                  {done} من {students.length} تقارير اتنشرت
                </span>
              </div>
              <ul className="divide-y divide-navy-100/70">
                {students.length === 0 && (
                  <li className="px-4 py-3 font-medium text-navy-700/85">لسه ما فيش طلاب في الجروب ده.</li>
                )}
                {students.map((e) => {
                  const rep = reports.find((r) => r.enrollment_id === e.id && r.month === month);
                  const status = rep?.published ? "✅ منشور" : rep ? "📝 مسودة" : "⏳ لسه ما اتعملش";
                  return (
                    <li key={e.id}>
                      <button type="button"
                        className={`flex w-full flex-wrap items-center justify-between gap-2 px-4 py-3 text-start transition hover:bg-brand-50 ${enrollmentId === e.id ? "bg-brand-50" : ""}`}
                        onClick={() => {
                          setEnrollmentId(e.id);
                          document.getElementById("report-form")?.scrollIntoView({ behavior: "smooth" });
                        }}>
                        <span className="font-bold text-navy-900">🎓 {e.profiles?.name || "طالب"}</span>
                        <span className={`rounded-full px-3 py-1 text-sm font-extrabold ring-1 ${rep?.published
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : rep ? "bg-amber-50 text-amber-700 ring-amber-200"
                          : "bg-navy-50 text-navy-700 ring-navy-100"}`}>{status}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <select className={inputCls} value={enrollmentId} onChange={(e) => setEnrollmentId(e.target.value)}>
          <option value="">اختار الطالب والجروب…</option>
          {active.map((e) => {
            const g = groupOf(e);
            const has = reports.some((r) => r.enrollment_id === e.id && r.month === month && r.published);
            return (
              <option key={e.id} value={e.id}>
                {has ? "✅ " : "📝 "}{e.profiles?.name || "طالب"} — {g?.course} · {g?.level} · جروب {g?.name}
              </option>
            );
          })}
        </select>
        <input className={inputCls} type="month" value={month} onChange={(e) => setMonth(e.target.value)} />
      </div>

      {selected && (
        <div id="report-form" className="mt-5 scroll-mt-6 space-y-5">
          <p className="rounded-xl bg-brand-50 px-4 py-3 font-bold text-navy-900 ring-1 ring-brand-100">
            🎓 {selected.profiles?.name} · {groupOf(selected)?.course} · {groupOf(selected)?.level}
            {" "}· المستوى {levelNumberOf(groupOf(selected)?.level ?? "")} من {totalLevelsOf(groupOf(selected)?.course ?? "")}
            {" "}· ✅ حضور الشهر: {monthAttendance.present} من {monthAttendance.total} سيشن (بيتحسب لوحده)
            {existing && <span className="ms-2 rounded-full bg-white px-3 py-0.5 text-sm font-extrabold text-brand-700 ring-1 ring-brand-100">
              {existing.published ? "منشور وثابت 🔒 ما بيتعدلش" : "مسودة محفوظة — تقدر تعدّلها"}
            </span>}
          </p>

          {/* سجل تقدم الطالب شهر بشهر في الكورس ده */}
          {(() => {
            const history = reports
              .filter((r) => r.enrollment_id === selected.id)
              .sort((a, b) => a.month.localeCompare(b.month));
            if (!history.length) return null;
            const avg = (r: StudentReport) => (r.skills ?? []).length
              ? (r.skills ?? []).reduce((x, y) => x + y.score, 0) / (r.skills ?? []).length : 0;
            return (
              <div className="rounded-2xl bg-navy-900 p-5 text-white">
                <p className="font-extrabold">📈 تطور {selected.profiles?.name} شهر بشهر — {groupOf(selected)?.course}</p>
                <div className="mt-4 flex items-end gap-3" dir="ltr">
                  {history.map((r) => (
                    <div key={r.id} className="flex flex-1 flex-col items-center gap-1">
                      <span className="text-xs font-extrabold text-brand-300">{avg(r).toFixed(1)}★</span>
                      <div className="flex h-28 w-full items-end overflow-hidden rounded-t-xl bg-white/10">
                        <div className="w-full bg-brand-500 transition-all"
                          style={{ height: `${(avg(r) / 5) * 100}%` }} />
                      </div>
                      <span className="text-xs font-bold" dir="ltr">{r.month}</span>
                      <span className="text-[11px] font-semibold text-white/70" dir="rtl">
                        مستوى {r.level_number}/{r.total_levels}
                      </span>
                    </div>
                  ))}
                </div>
                <ul className="mt-4 space-y-2">
                  {[...history].reverse().map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/10 px-4 py-2.5 font-semibold">
                      <span dir="ltr" className="font-extrabold">{r.month}</span>
                      <span>🗺️ مستوى {r.level_number} من {r.total_levels}</span>
                      <span>⭐ مهارات {avg(r).toFixed(1)}/5</span>
                      <span>🚀 مشروع {r.project_progress}%</span>
                      <span>✅ حضور {r.attendance_present}/{r.attendance_total}</span>
                      <span>{r.published ? "منشور ✅" : "مسودة 📝"}</span>
                      <button type="button" className="rounded-full bg-white px-3 py-1 text-sm font-extrabold text-navy-900"
                        onClick={() => setMonth(r.month)}>افتح/عدّل</button>
                    </li>
                  ))}
                </ul>
                {history.length > 1 && (
                  <p className="mt-3 font-bold text-brand-100">
                    التطور من أول تقرير لآخر تقرير: المهارات من {avg(history[0]).toFixed(1)}★ لـ{avg(history[history.length - 1]).toFixed(1)}★
                    {" "}· المشروع من {history[0].project_progress}% لـ{history[history.length - 1].project_progress}%
                  </p>
                )}
              </div>
            );
          })()}

          <div>
            <p className="font-extrabold text-navy-900">⭐ تقييم المهارات</p>
            <ul className="mt-2 space-y-2">
              {skills.map((s, i) => (
                <li key={s.name} className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-navy-800">{s.name}</span>
                  <span className="flex gap-1" dir="ltr">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} type="button" aria-label={`${s.name} ${n}`}
                        className={`text-2xl transition ${n <= s.score ? "text-amber-400" : "text-navy-100 hover:text-amber-200"}`}
                        onClick={() => setSkills(skills.map((x, j) => j === i ? { ...x, score: n } : x))}>
                        ★
                      </button>
                    ))}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <label className="font-extrabold text-navy-900">💪 نقاط القوة</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {STRENGTH_CHIPS.map((c) => (
                <button key={c} type="button" className={ghostCls} onClick={() => addChip(strengths, setStrengths, c)}>+ {c}</button>
              ))}
            </div>
            <textarea className={`${inputCls} mt-2 resize-none`} rows={2} value={strengths}
              onChange={(e) => setStrengths(e.target.value)} placeholder="إيه اللي الطالب متميز فيه الشهر ده؟" />
          </div>
          <div>
            <label className="font-extrabold text-navy-900">🎯 هنشتغل على</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {IMPROVE_CHIPS.map((c) => (
                <button key={c} type="button" className={ghostCls} onClick={() => addChip(improve, setImprove, c)}>+ {c}</button>
              ))}
            </div>
            <textarea className={`${inputCls} mt-2 resize-none`} rows={2} value={improve}
              onChange={(e) => setImprove(e.target.value)} placeholder="إيه اللي محتاج يتحسن الشهر الجاي؟" />
          </div>
          <div>
            <label className="font-extrabold text-navy-900">
              🚀 تقدم المشروع النهائي: {projectProgress}%
            </label>
            <input type="range" min={0} max={100} step={5} value={projectProgress}
              onChange={(e) => setProjectProgress(Number(e.target.value))}
              className="mt-2 w-full accent-[#f97316]" />
            <input className={`${inputCls} mt-2`} value={projectNote}
              onChange={(e) => setProjectNote(e.target.value)}
              placeholder="وصل لفين في المشروع؟ (اختياري)" />
          </div>
          {lastMonthReport && !existing && (
            <button type="button" className={`${ghostCls} !ring-brand-400`} onClick={copyLastMonth}>
              📋 انسخ تقرير الشهر اللي فات وعدّل بس
            </button>
          )}
          <div>
            <label className="font-extrabold text-navy-900">💬 كلمة المدرس</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {["أداء ممتاز الشهر ده، فخور بيك 👏", "تقدم واضح وملحوظ، كمّل كده 🚀", "محتاج تركيز أكتر الشهر الجاي وهنوصل 💪"].map((c) => (
                <button key={c} type="button" className={ghostCls} onClick={() => setComment(c)}>+ {c}</button>
              ))}
            </div>
            <textarea className={`${inputCls} mt-2 resize-none`} rows={3} value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="رسالة تشجيع للطالب وولي الأمر…" />
          </div>
          <div>
            <label className="font-extrabold text-navy-900">⏭️ الخطوات الجاية</label>
            <div className="mt-2 flex flex-wrap gap-2">
              {["نكمل المشروع ونعرضه آخر الشهر", "نبدأ المستوى الجاي", "تدريبات إضافية على نقاط التحسين"].map((c) => (
                <button key={c} type="button" className={ghostCls} onClick={() => addChip(nextSteps, setNextSteps, c)}>+ {c}</button>
              ))}
            </div>
            <textarea className={`${inputCls} mt-2 resize-none`} rows={2} value={nextSteps}
              onChange={(e) => setNextSteps(e.target.value)}
              placeholder="هنعمل إيه الشهر الجاي؟" />
          </div>
          {existing?.published ? (
            <p className="rounded-xl bg-navy-50 px-4 py-3 font-bold text-navy-800 ring-1 ring-navy-100">
              🔒 التقرير ده اتنشر وبقى سجل ثابت في تاريخ تقدم الطالب، ما بيتعدلش ولا بيتمسح.
              التقرير الجديد بيبقى لشهر جديد.
            </p>
          ) : (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={btnCls} disabled={saving} onClick={() => void save(true)}>
              {saving ? "بينشر…" : "📤 نشر التقرير للطالب"}
            </button>
            <button type="button" className={ghostCls} disabled={saving} onClick={() => void save(false)}>
              حفظ كمسودة
            </button>
            {existing && (
              <button type="button" className={`${ghostCls} !text-red-600`} disabled={saving}
                onClick={() => void (async () => {
                  if (!window.confirm("متأكد إنك عايز تمسح التقرير ده؟")) return;
                  await deleteReport(existing.id).catch(() => undefined);
                  setNotice("اتمسح التقرير."); await reload();
                })()}>
                مسح التقرير
              </button>
            )}
          </div>
          )}
        </div>
      )}
    </section>
  );
}
