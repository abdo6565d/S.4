"use client";
/**
 * إدارة بورتال الطلاب من الأدمن: جروبات بمواعيد كل يوم بساعته،
 * رابط جلسة لكل جروب، طلاب، دفع شهري، حضور جروب كامل، ورسائل.
 * الكورسات والليفلز من بيانات الموقع نفسها (data/courses).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { COURSES } from "@/data/courses";
import {
  fetchStudents, fetchGroups, fetchAllEnrollments, fetchAllAttendance, fetchMessages,
  fetchAllPayments, fetchStudentPasswords, createStudentAccount, updateStudentVisibility, deleteStudent,
  saveGroup, deleteGroup, createEnrollment, updateEnrollment, deleteEnrollment,
  savePayment, deletePayment, markAttendanceBulk, deleteAttendance, markMessageRead,
  WEEK_DAYS, currentMonth, formatTime, groupSchedule, normalizeDay, normalizeTime,
  type Profile, type PortalGroup, type Enrollment, type AttendanceRow,
  type PortalMessage, type Payment, type ScheduleSlot,
} from "@/lib/supabase/portal";

const inputCls = "w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-3.5 py-2.5 font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100";
const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";
const btnCls = "rounded-full bg-brand-500 px-6 py-2.5 font-extrabold text-white transition hover:bg-brand-600 disabled:opacity-50";
const ghostCls = "rounded-full bg-white px-4 py-2 font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400";
const chip = (tone: string) => `ms-2 rounded-full px-2.5 py-0.5 text-xs font-extrabold ring-1 ${tone}`;
const payChip = (st: string, paid?: number, due?: number) =>
  st === "full" ? <span className={chip("bg-emerald-50 text-emerald-700 ring-emerald-200")}>كامل ✅</span>
  : st === "partial" ? <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>جزئي {Number(paid)}/{Number(due)}</span>
  : <span className={chip("bg-red-50 text-red-600 ring-red-200")}>لسه ما دفعش</span>;

export default function PortalManager() {
  const [students, setStudents] = useState<Profile[]>([]);
  const [groups, setGroups] = useState<PortalGroup[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [messages, setMessages] = useState<PortalMessage[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState("");
  const [paymentsMissing, setPaymentsMissing] = useState(false);
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [passwordsMissing, setPasswordsMissing] = useState(false);
  const [shownPw, setShownPw] = useState<Record<string, boolean>>({});
  const enrollRef = useRef<HTMLElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const groupFormRef = useRef<HTMLElement>(null);
  const [notice, setNotice] = useState("");

  const [studentForm, setStudentForm] = useState({
    name: "", email: "", password: "", parent_name: "", parent_phone: "",
    group_id: "", payment_status: "partial" as "full" | "partial",
    amount_paid: "", amount_total: "1400", show_payment: true,
  });
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [groupForm, setGroupForm] = useState({
    id: "", name: "", course: COURSES[0].title, level: `Level 1 — ${COURSES[0].levels[0].title}`,
    schedule: [{ day: "السبت", time: "17:00" }] as ScheduleSlot[], session_link: "",
  });
  const [linkDrafts, setLinkDrafts] = useState<Record<string, string>>({});
  const [enrollForm, setEnrollForm] = useState({ student_id: "", group_id: "", payment_status: "partial" as "full" | "partial", amount_paid: "", amount_total: "1400", show_payment: true });
  const [payForm, setPayForm] = useState({ enrollment_id: "", month: currentMonth(), amount_due: "1400", amount_paid: "", status: "partial" as Payment["status"], note: "" });
  const [attGroup, setAttGroup] = useState("");
  const [attDate, setAttDate] = useState(new Date().toISOString().slice(0, 10));
  const [attMarks, setAttMarks] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    // كل قسم لوحده: لو جدول الدفع الشهري لسه مش موجود، باقي الأقسام تشتغل عادي.
    const [s, g, e, a, m, p, pw] = await Promise.allSettled([
      fetchStudents(), fetchGroups(), fetchAllEnrollments(),
      fetchAllAttendance(), fetchMessages(), fetchAllPayments(),
      fetchStudentPasswords(),
    ]);
    if (s.status === "fulfilled") setStudents(s.value);
    if (g.status === "fulfilled") setGroups(g.value);
    if (e.status === "fulfilled") setEnrollments(e.value);
    if (a.status === "fulfilled") setAttendance(a.value);
    if (m.status === "fulfilled") setMessages(m.value);
    if (p.status === "fulfilled") { setPayments(p.value); setPaymentsMissing(false); }
    else setPaymentsMissing(true);
    if (pw.status === "fulfilled") { setPasswords(pw.value); setPasswordsMissing(false); }
    else setPasswordsMissing(true);
    const coreFailed = [s, g, e, a, m].some((r) => r.status === "rejected");
    setError(coreFailed
      ? "في بيانات مش قادر أجيبها. اتأكد إنك مسجل دخولك كأدمن وإن ملفات إعداد البورتال اتشغلت في SQL Editor."
      : "");
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function act(fn: () => Promise<void>, ok: string) {
    try { await fn(); setNotice(ok); setError(""); await load(); }
    catch (e) {
      setNotice("");
      const raw = e instanceof Error ? e.message
        : (e as { message?: string })?.message ?? "";
      setError(/duplicate|unique/i.test(raw)
        ? "البيانات دي موجودة أصلًا: الطالب مشترك في الجروب ده قبل كده، فمش هيتسجل تاني. عدّل دفع الشهر من قسم الدفع الشهري."
        : /payments|schedule|schema cache|does not exist|relation/i.test(raw)
          ? "في جزء من إعداد البورتال لسه ناقص في Supabase. شغل ملف supabase/portal-update-1.sql مرة واحدة في SQL Editor وبعدين جرب تاني."
          : /permission|policy|row-level/i.test(raw)
            ? "صلاحياتك الحالية مش أدمن، فالحفظ اترفض. سجل خروج وادخل بإيميل الأدمن."
            : /[\u0600-\u06FF]/.test(raw) ? raw : "حصلت مشكلة، جرب تاني.");
    } finally {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  const studentName = (id: string) => students.find((s) => s.id === id)?.name || "طالب";
  const unread = messages.filter((m) => !m.is_read).length;
  const month = currentMonth();
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
  const paymentOf = useCallback((enrollmentId: string, m: string) =>
    payments.find((p) => p.enrollment_id === enrollmentId && p.month === m), [payments]);
  const missingThisMonth = enrollments.filter((e) => !paymentOf(e.id, month));
  const courseLevels = COURSES.find((c) => c.title === groupForm.course)?.levels ?? [];

  const attEnrollments = useMemo(
    () => enrollments.filter((e) => e.group_id === attGroup), [enrollments, attGroup]);
  useEffect(() => {
    const marks: Record<string, boolean> = {};
    for (const e of attEnrollments) {
      const existing = attendance.find(
        (a) => a.enrollment_id === e.id && a.session_date === attDate);
      marks[e.id] = existing ? existing.present : true;
    }
    setAttMarks(marks);
  }, [attGroup, attDate, attendance, attEnrollments]);

  function resetGroupForm() {
    setGroupForm({
      id: "", name: "", course: COURSES[0].title,
      level: `Level 1 — ${COURSES[0].levels[0].title}`,
      schedule: [{ day: "السبت", time: "17:00" }], session_link: "",
    });
  }
  function editGroup(g: PortalGroup) {
    const course = COURSES.some((c) => c.title === g.course) ? g.course : COURSES[0].title;
    const levels = COURSES.find((c) => c.title === course)!.levels;
    const level = levels.some((l, i) => `Level ${i + 1} — ${l.title}` === g.level)
      ? g.level : `Level 1 — ${levels[0].title}`;
    const schedule = groupSchedule(g).map((s) => ({
      day: WEEK_DAYS.includes(normalizeDay(s.day)) ? normalizeDay(s.day) : "السبت",
      time: normalizeTime(s.time) || "17:00",
    }));
    setGroupForm({
      id: g.id, name: g.name, course, level,
      schedule: schedule.length ? schedule : [{ day: "السبت", time: "17:00" }],
      session_link: g.session_link,
    });
    groupFormRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div ref={topRef} className="mt-6 space-y-6">
      {error && <p className="rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
      {notice && <p className="rounded-xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-700">{notice}</p>}
      {paymentsMissing && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
          ⚠️ جدول الدفع الشهري لسه مش موجود في Supabase، فالدفع الشهري مش هيتسجل. شغل ملف
          supabase/portal-update-1.sql مرة واحدة في SQL Editor. باقي الأقسام شغالة عادي.
        </p>
      )}
      {passwordsMissing && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
          ⚠️ باسوردات الطلاب لسه مش بتظهر. شغل ملف supabase/portal-update-2.sql مرة واحدة
          في SQL Editor، وحدّث دالة create-student من ملفها في Edge Functions.
          باقي الأقسام شغالة عادي.
        </p>
      )}
      {missingThisMonth.length > 0 && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
          🔔 شهر جديد ({monthLabel}): لسه ما اتسجلش دفع الشهر ده لـ{" "}
          {missingThisMonth.map((e) => `${e.profiles?.name || studentName(e.student_id)} (${e.portal_groups?.name})`).join("، ")}.
          سجل دفعهم من قسم الدفع الشهري تحت.
        </p>
      )}

      {/* ---------- الجروبات ---------- */}
      <section ref={groupFormRef} className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">👥 الجروبات</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <input className={inputCls} placeholder="اسم الجروب (مثال: RoboTeam1)" value={groupForm.name}
            onChange={(e) => setGroupForm({ ...groupForm, name: e.target.value })} />
          <select className={inputCls} value={groupForm.course}
            onChange={(e) => {
              const c = COURSES.find((x) => x.title === e.target.value)!;
              setGroupForm({ ...groupForm, course: c.title, level: `Level 1 — ${c.levels[0].title}` });
            }}>
            {COURSES.map((c) => <option key={c.slug} value={c.title}>{c.title}</option>)}
          </select>
          <select className={inputCls} value={groupForm.level}
            onChange={(e) => setGroupForm({ ...groupForm, level: e.target.value })}>
            {courseLevels.map((l, i) => {
              const v = `Level ${i + 1} — ${l.title}`;
              return <option key={v} value={v}>{v}</option>;
            })}
          </select>
        </div>
        <p className="mt-4 font-extrabold text-navy-900">📅 مواعيد الجروب — كل يوم بساعته</p>
        <div className="mt-2 space-y-2">
          {groupForm.schedule.map((slot, i) => (
            <div key={i} className="flex flex-wrap items-center gap-2">
              <select className={`${inputCls} !w-40`} value={slot.day}
                onChange={(e) => setGroupForm({ ...groupForm, schedule: groupForm.schedule.map((s, j) => j === i ? { ...s, day: e.target.value } : s) })}>
                {WEEK_DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
              <input type="time" className={`${inputCls} !w-40`} value={slot.time}
                onChange={(e) => setGroupForm({ ...groupForm, schedule: groupForm.schedule.map((s, j) => j === i ? { ...s, time: e.target.value } : s) })} />
              <span className="font-bold text-navy-700/80">{slot.day} {formatTime(slot.time)}</span>
              {groupForm.schedule.length > 1 && (
                <button type="button" className={`${ghostCls} text-red-600`}
                  onClick={() => setGroupForm({ ...groupForm, schedule: groupForm.schedule.filter((_, j) => j !== i) })}>
                  شيل اليوم
                </button>
              )}
            </div>
          ))}
          <button type="button" className={ghostCls}
            onClick={() => setGroupForm({ ...groupForm, schedule: [...groupForm.schedule, { day: "الأربعاء", time: "17:00" }] })}>
            ➕ ضيف يوم تاني
          </button>
        </div>
        <input className={`${inputCls} mt-4 text-left`} dir="ltr" placeholder="رابط الجلسة (اختياري دلوقتي — تقدر تحطه بعدين من كارت الجروب)"
          value={groupForm.session_link}
          onChange={(e) => setGroupForm({ ...groupForm, session_link: e.target.value })} />
        <div className="mt-4 flex gap-2">
          <button type="button" className={btnCls} disabled={!groupForm.name.trim()}
            onClick={() => void act(async () => {
              const scheduleSaved = await saveGroup({
                id: groupForm.id || undefined, name: groupForm.name,
                course: groupForm.course, level: groupForm.level,
                schedule: groupForm.schedule,
                days: groupForm.schedule.map((s) => s.day).join("، "),
                session_time: groupForm.schedule[0] ? formatTime(groupForm.schedule[0].time) : "",
                session_link: groupForm.session_link.trim(),
              });
              resetGroupForm();
              if (!scheduleSaved) {
                throw new Error("اتحفظ الجروب، بس ساعات كل يوم لسه محتاجة ملف supabase/portal-update-1.sql يتشغل في SQL Editor عشان تتسجل.");
              }
            }, "اتحفظ الجروب بمواعيده ✅")}>
            {groupForm.id ? "احفظ التعديل" : "ضيف جروب"}
          </button>
          {groupForm.id && <button type="button" className={ghostCls} onClick={resetGroupForm}>إلغاء</button>}
        </div>
        <ul className="mt-4 space-y-3">
          {groups.map((g) => (
            <li key={g.id} className="rounded-2xl bg-[#fbfdff] p-4 ring-1 ring-navy-100/70">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-navy-900">
                  {g.name} <span className="font-medium text-navy-700/70">— {g.course} · {g.level}</span>
                </span>
                <span className="flex gap-2">
                  <button type="button" className={ghostCls} onClick={() => editGroup(g)}>تعديل</button>
                  <button type="button" className={`${ghostCls} text-red-600`} onClick={() => void act(() => deleteGroup(g.id), "اتمسح الجروب")}>مسح</button>
                </span>
              </div>
              <p className="mt-1.5 font-medium text-navy-800">
                📅 {groupSchedule(g).map((s) => `${s.day} ${formatTime(s.time)}`).join(" · ") || "لسه ما فيش مواعيد"}
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="font-extrabold text-navy-900">🎟️ رابط جلسة الجروب:</span>
                <input dir="ltr" className={`${inputCls} !w-auto min-w-64 flex-1 text-left`}
                  placeholder="الصق رابط الجلسة هنا وهيظهر لكل طلاب الجروب"
                  value={linkDrafts[g.id] ?? g.session_link}
                  onChange={(e) => setLinkDrafts({ ...linkDrafts, [g.id]: e.target.value })} />
                <button type="button" className={btnCls}
                  onClick={() => void act(async () => {
                    await saveGroup({ id: g.id, name: g.name, session_link: (linkDrafts[g.id] ?? g.session_link).trim() });
                  }, "اتحفظ رابط الجلسة، وهيظهر لكل طلاب الجروب 🎟️")}>
                  احفظ الرابط
                </button>
                {g.session_link && <span className={chip("bg-emerald-50 text-emerald-700 ring-emerald-200")}>الرابط ظاهر للطلاب ✅</span>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- الطلاب ---------- */}
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">🎓 الطلاب ({students.length})</h2>
        <p className="mt-1 font-medium text-navy-700/85">
          فورم واحد يعمل كل حاجة: حساب دخول الطالب بالإيميل والباسورد، وبياناته، واشتراكه في الجروب ودفع الشهر الحالي.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <input className={inputCls} placeholder="اسم الطالب" value={studentForm.name}
            onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} />
          <input className={`${inputCls} text-left`} dir="ltr" placeholder="إيميل الدخول" value={studentForm.email}
            onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} />
          <input className={`${inputCls} text-left`} dir="ltr" type="text" placeholder="باسورد الدخول (6 حروف على الأقل)" value={studentForm.password}
            onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })} />
          <input className={inputCls} placeholder="اسم ولي الأمر (اختياري)" value={studentForm.parent_name}
            onChange={(e) => setStudentForm({ ...studentForm, parent_name: e.target.value })} />
          <input className={`${inputCls} text-left`} dir="ltr" placeholder="موبايل ولي الأمر (اختياري)" value={studentForm.parent_phone}
            onChange={(e) => setStudentForm({ ...studentForm, parent_phone: e.target.value })} />
          <select className={inputCls} value={studentForm.group_id}
            onChange={(e) => setStudentForm({ ...studentForm, group_id: e.target.value })}>
            <option value="">الجروب (اختياري دلوقتي)</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name} — {g.course}</option>)}
          </select>
          <select className={inputCls} value={studentForm.payment_status}
            onChange={(e) => setStudentForm({ ...studentForm, payment_status: e.target.value as "full" | "partial" })}>
            <option value="partial">دفع جزئي</option>
            <option value="full">دفع كامل</option>
          </select>
          <input className={inputCls} type="number" placeholder="مدفوع الشهر ده (ج.م)" value={studentForm.amount_paid}
            onChange={(e) => setStudentForm({ ...studentForm, amount_paid: e.target.value })} />
          <input className={inputCls} type="number" placeholder="مستحق الشهر ده (ج.م)" value={studentForm.amount_total}
            onChange={(e) => setStudentForm({ ...studentForm, amount_total: e.target.value })} />
          <label className="flex items-center gap-2 font-bold text-navy-800">
            <input type="checkbox" checked={studentForm.show_payment}
              onChange={(e) => setStudentForm({ ...studentForm, show_payment: e.target.checked })} />
            إظهار الدفع للطالب
          </label>
        </div>
        <button type="button" className={`${btnCls} mt-4`}
          disabled={creatingStudent || !studentForm.name.trim() || !studentForm.email.trim() || studentForm.password.length < 6}
          onClick={() => void (async () => {
            setCreatingStudent(true);
            try {
              const msg = await createStudentAccount({
                name: studentForm.name, email: studentForm.email, password: studentForm.password,
                parent_name: studentForm.parent_name, parent_phone: studentForm.parent_phone,
                group_id: studentForm.group_id, payment_status: studentForm.payment_status,
                amount_paid: Number(studentForm.amount_paid) || 0,
                amount_total: Number(studentForm.amount_total) || 0,
                show_payment: studentForm.show_payment,
              });
              // دفع الشهر الحالي يتسجل على طول لو اخترت جروب.
              if (studentForm.group_id) {
                const [freshStudents, freshEnrollments] = await Promise.all([
                  fetchStudents(), fetchAllEnrollments(),
                ]);
                const stu = freshStudents.find(
                  (s) => s.email === studentForm.email.trim().toLowerCase());
                const enr = freshEnrollments.find(
                  (e) => e.student_id === stu?.id && e.group_id === studentForm.group_id);
                if (stu && enr) {
                  await savePayment({
                    enrollment_id: enr.id, student_id: stu.id, month,
                    amount_due: Number(studentForm.amount_total) || 0,
                    amount_paid: Number(studentForm.amount_paid) || 0,
                    status: studentForm.payment_status,
                  });
                }
              }
              setNotice(msg); setError("");
              setStudentForm({
                name: "", email: "", password: "", parent_name: "", parent_phone: "",
                group_id: "", payment_status: "partial", amount_paid: "", amount_total: "1400", show_payment: true,
              });
              await load();
            } catch (e) {
              setNotice("");
              setError(e instanceof Error ? e.message : "حصلت مشكلة، جرب تاني.");
            } finally { setCreatingStudent(false); }
          })()}>
          {creatingStudent ? "بينشئ الحساب…" : "إنشاء حساب الطالب"}
        </button>
        <ul className="mt-4 divide-y divide-navy-100/70">
          {students.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <span className="font-bold text-navy-900">
                {s.name} <span dir="ltr" className="font-medium text-navy-700/70">{s.email}</span>
                {!s.user_id && <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>لسه ما دخلش أول مرة</span>}
                <span className="mt-1 flex flex-wrap items-center gap-2 font-medium text-navy-700/85">
                  🔑 الباسورد:
                  {passwords[s.id]
                    ? <>
                        <span dir="ltr" className="font-extrabold text-navy-900">
                          {shownPw[s.id] ? passwords[s.id] : "••••••••"}
                        </span>
                        <button type="button" className={ghostCls}
                          onClick={() => setShownPw({ ...shownPw, [s.id]: !shownPw[s.id] })}>
                          {shownPw[s.id] ? "🙈 اخفي" : "👁️ اظهر"}
                        </button>
                        <button type="button" className={ghostCls}
                          onClick={() => void navigator.clipboard?.writeText(passwords[s.id])}>
                          📋 نسخ
                        </button>
                      </>
                    : <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>
                        مش متسجل لسه — حدّثه من فورم إنشاء الطالب فوق بنفس الإيميل وهيتسجل
                      </span>}
                </span>
                <span className="mt-1 flex flex-wrap items-center gap-2 font-medium text-navy-700/85">
                  📚 جروباته:
                  {enrollments.filter((e) => e.student_id === s.id).length === 0
                    ? "لسه مش مشترك في أي جروب"
                    : enrollments.filter((e) => e.student_id === s.id).map((e) => (
                        <span key={e.id} className={chip("bg-brand-50 text-brand-700 ring-brand-100")}>
                          {e.portal_groups?.course} — {e.portal_groups?.name}
                        </span>
                      ))}
                  <button type="button" className={ghostCls}
                    onClick={() => {
                      setEnrollForm({ ...enrollForm, student_id: s.id, group_id: "" });
                      enrollRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}>
                    ➕ ضيفه لجروب / كورس تاني
                  </button>
                </span>
              </span>
              <span className="flex flex-wrap items-center gap-3 font-bold text-navy-800">
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={s.show_payment}
                    onChange={(e) => void act(() => updateStudentVisibility(s.id, { show_payment: e.target.checked }), "اتحدثت إعدادات الظهور")} />
                  إظهار الدفع
                </label>
                <label className="flex items-center gap-1.5">
                  <input type="checkbox" checked={s.show_attendance}
                    onChange={(e) => void act(() => updateStudentVisibility(s.id, { show_attendance: e.target.checked }), "اتحدثت إعدادات الظهور")} />
                  إظهار الحضور
                </label>
                <button type="button" className={`${ghostCls} text-red-600`} onClick={() => void act(() => deleteStudent(s.id), "اتمسح الطالب")}>مسح</button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- الاشتراكات والدفع الشهري ---------- */}
      <section ref={enrollRef} className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">🧾 الاشتراكات والدفع الشهري</h2>
        <p className="mt-1 font-medium text-navy-700/85">
          من هنا تضيف طالب موجود أصلًا لجروب أو كورس تاني بنفس حسابه وباسورده،
          من غير ما تعمل حساب جديد. وكل شهر له دفع لوحده لكل اشتراك، وأول ما شهر
          جديد يبدأ هتلاقي تنبيه فوق بأسماء اللي لسه ما اتسجلش دفعهم.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select className={inputCls} value={enrollForm.student_id}
            onChange={(e) => setEnrollForm({ ...enrollForm, student_id: e.target.value })}>
            <option value="">اختار الطالب</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className={inputCls} value={enrollForm.group_id}
            onChange={(e) => setEnrollForm({ ...enrollForm, group_id: e.target.value })}>
            <option value="">اختار الجروب</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name} — {g.course}</option>)}
          </select>
          <select className={inputCls} value={enrollForm.payment_status}
            onChange={(e) => setEnrollForm({ ...enrollForm, payment_status: e.target.value as "full" | "partial" })}>
            <option value="partial">دفع جزئي</option>
            <option value="full">دفع كامل</option>
          </select>
          <input className={inputCls} type="number" placeholder="مدفوع الشهر ده (ج.م)" value={enrollForm.amount_paid}
            onChange={(e) => setEnrollForm({ ...enrollForm, amount_paid: e.target.value })} />
          <input className={inputCls} type="number" placeholder="مستحق الشهر ده (ج.م)" value={enrollForm.amount_total}
            onChange={(e) => setEnrollForm({ ...enrollForm, amount_total: e.target.value })} />
          <label className="flex items-center gap-2 font-bold text-navy-800">
            <input type="checkbox" checked={enrollForm.show_payment}
              onChange={(e) => setEnrollForm({ ...enrollForm, show_payment: e.target.checked })} />
            إظهار الدفع للطالب
          </label>
        </div>
        <button type="button" className={`${btnCls} mt-4`} disabled={!enrollForm.student_id || !enrollForm.group_id}
          onClick={() => void act(async () => {
            if (enrollments.some((x) => x.student_id === enrollForm.student_id && x.group_id === enrollForm.group_id)) {
              throw new Error("الطالب ده مشترك في الجروب ده أصلًا، فمش هيتسجل تاني. عدّل دفع الشهر من قسم تسجيل / تعديل دفع شهر تحت.");
            }
            const enrollmentId = await createEnrollment({
              student_id: enrollForm.student_id, group_id: enrollForm.group_id,
              payment_status: enrollForm.payment_status,
              amount_paid: Number(enrollForm.amount_paid) || 0,
              amount_total: Number(enrollForm.amount_total) || 0,
              show_payment: enrollForm.show_payment,
            });
            if (enrollmentId) {
              await savePayment({
                enrollment_id: enrollmentId, student_id: enrollForm.student_id, month,
                amount_due: Number(enrollForm.amount_total) || 0,
                amount_paid: Number(enrollForm.amount_paid) || 0,
                status: enrollForm.payment_status,
              });
            }
          }, "اتسجل الاشتراك ودفع الشهر ✅")}>
          ضيف الطالب للجروب وسجل دفع الشهر
        </button>

        <h3 className="mt-8 text-lg font-extrabold text-navy-900">💰 تسجيل / تعديل دفع شهر</h3>
        <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <select className={inputCls} value={payForm.enrollment_id}
            onChange={(e) => {
              const enr = enrollments.find((x) => x.id === e.target.value);
              const existing = e.target.value ? paymentOf(e.target.value, payForm.month) : undefined;
              setPayForm({
                ...payForm, enrollment_id: e.target.value,
                amount_due: String(existing?.amount_due ?? enr?.amount_total ?? 1400),
                amount_paid: String(existing?.amount_paid ?? ""),
                status: existing?.status ?? "partial",
                note: existing?.note ?? "",
              });
            }}>
            <option value="">اختار الطالب والجروب</option>
            {enrollments.map((e) => (
              <option key={e.id} value={e.id}>
                {(e.profiles?.name || studentName(e.student_id))} — {e.portal_groups?.name}
              </option>
            ))}
          </select>
          <input className={inputCls} type="month" value={payForm.month}
            onChange={(e) => {
              const existing = payForm.enrollment_id ? paymentOf(payForm.enrollment_id, e.target.value) : undefined;
              setPayForm({
                ...payForm, month: e.target.value,
                amount_due: String(existing?.amount_due ?? payForm.amount_due),
                amount_paid: String(existing?.amount_paid ?? ""),
                status: existing?.status ?? "unpaid",
                note: existing?.note ?? "",
              });
            }} />
          <select className={inputCls} value={payForm.status}
            onChange={(e) => setPayForm({ ...payForm, status: e.target.value as Payment["status"] })}>
            <option value="full">دفع كامل</option>
            <option value="partial">دفع جزئي</option>
            <option value="unpaid">لسه ما دفعش</option>
          </select>
          <input className={inputCls} type="number" placeholder="المستحق (ج.م)" value={payForm.amount_due}
            onChange={(e) => setPayForm({ ...payForm, amount_due: e.target.value })} />
          <input className={inputCls} type="number" placeholder="المدفوع (ج.م)" value={payForm.amount_paid}
            onChange={(e) => setPayForm({ ...payForm, amount_paid: e.target.value })} />
          <input className={inputCls} placeholder="ملحوظة (اختياري)" value={payForm.note}
            onChange={(e) => setPayForm({ ...payForm, note: e.target.value })} />
        </div>
        <button type="button" className={`${btnCls} mt-4`} disabled={!payForm.enrollment_id || !payForm.month}
          onClick={() => void act(async () => {
            const enr = enrollments.find((e) => e.id === payForm.enrollment_id);
            if (!enr) throw new Error("no-enrollment");
            await savePayment({
              enrollment_id: enr.id, student_id: enr.student_id, month: payForm.month,
              amount_due: Number(payForm.amount_due) || 0,
              amount_paid: Number(payForm.amount_paid) || 0,
              status: payForm.status, note: payForm.note,
            });
          }, "اتحفظ دفع الشهر ✅")}>
          احفظ دفع الشهر
        </button>

        <ul className="mt-6 divide-y divide-navy-100/70">
          {enrollments.map((e) => {
            const cur = paymentOf(e.id, month);
            const history = payments.filter((p) => p.enrollment_id === e.id);
            return (
              <li key={e.id} className="py-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-navy-900">
                    {e.profiles?.name || studentName(e.student_id)}
                    <span className="font-medium text-navy-700/70"> — {e.portal_groups?.name} · {e.portal_groups?.course}</span>
                    <span className="ms-2 font-medium text-navy-700/70">دفع {monthLabel}:</span>
                    {cur ? payChip(cur.status, cur.amount_paid, cur.amount_due)
                      : <span className={chip("bg-red-50 text-red-600 ring-red-200")}>لسه ما اتسجلش ⚠️</span>}
                  </span>
                  <span className="flex flex-wrap gap-2">
                    <button type="button" className={ghostCls}
                      onClick={() => void act(() => updateEnrollment(e.id, { show_payment: !e.show_payment }), "اتحدثت إعدادات الظهور")}>
                      {e.show_payment ? "اخفي الدفع عن الطالب" : "اظهر الدفع للطالب"}
                    </button>
                    <button type="button" className={`${ghostCls} text-red-600`}
                      onClick={() => void act(() => deleteEnrollment(e.id), "اتمسح الاشتراك")}>مسح الاشتراك</button>
                  </span>
                </div>
                {history.length > 0 && (
                  <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-medium text-navy-700/85">
                    {history.map((p) => (
                      <span key={p.id} className="inline-flex items-center">
                        <span dir="ltr">{p.month}</span>:{payChip(p.status, p.amount_paid, p.amount_due)}
                        <button type="button" className="ms-1 font-bold text-red-500" title="مسح دفع الشهر ده"
                          onClick={() => void act(() => deletePayment(p.id), "اتمسح دفع الشهر")}>✕</button>
                      </span>
                    ))}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* ---------- الحضور: جروب كامل ---------- */}
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">✅ الحضور والغياب</h2>
        <p className="mt-1 font-medium text-navy-700/85">
          اختار الجروب والتاريخ، هيظهر كل طلاب الجروب، علم على كل واحد حاضر ولا غايب واحفظهم كلهم مرة واحدة.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <select className={inputCls} value={attGroup} onChange={(e) => setAttGroup(e.target.value)}>
            <option value="">اختار الجروب</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.name} — {g.course}</option>)}
          </select>
          <input className={inputCls} type="date" value={attDate}
            onChange={(e) => setAttDate(e.target.value)} />
        </div>
        {attGroup && (
          attEnrollments.length === 0
            ? <p className="mt-4 font-medium text-navy-700/85">الجروب ده لسه ما فيهوش طلاب.</p>
            : (
              <>
                <ul className="mt-4 divide-y divide-navy-100/70">
                  {attEnrollments.map((e) => {
                    const present = attMarks[e.id] ?? true;
                    return (
                      <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <span className="font-bold text-navy-900">
                          {e.profiles?.name || studentName(e.student_id)}
                        </span>
                        <span className="flex gap-2">
                          <button type="button"
                            className={`rounded-full px-5 py-2 font-extrabold ring-1 transition ${present ? "bg-emerald-500 text-white ring-emerald-500" : "bg-white text-navy-700 ring-navy-100 hover:ring-emerald-400"}`}
                            onClick={() => setAttMarks({ ...attMarks, [e.id]: true })}>
                            حاضر ✅
                          </button>
                          <button type="button"
                            className={`rounded-full px-5 py-2 font-extrabold ring-1 transition ${!present ? "bg-red-500 text-white ring-red-500" : "bg-white text-navy-700 ring-navy-100 hover:ring-red-400"}`}
                            onClick={() => setAttMarks({ ...attMarks, [e.id]: false })}>
                            غايب ❌
                          </button>
                        </span>
                      </li>
                    );
                  })}
                </ul>
                <button type="button" className={`${btnCls} mt-4`} disabled={!attDate}
                  onClick={() => void act(async () => {
                    await markAttendanceBulk(attEnrollments.map((e) => ({
                      enrollment_id: e.id, student_id: e.student_id,
                      session_date: attDate, present: attMarks[e.id] ?? true,
                    })));
                  }, "اتحفظ حضور الجروب كله ✅")}>
                  احفظ حضور الجروب كله
                </button>
              </>
            )
        )}
        <ul className="mt-6 divide-y divide-navy-100/70">
          {attendance.slice(0, 20).map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-2 py-2.5">
              <span className="font-bold text-navy-900">
                {studentName(a.student_id)}
                <span className="font-medium text-navy-700/70">
                  {" — "}{enrollments.find((e) => e.id === a.enrollment_id)?.portal_groups?.course}
                  {" · "}{enrollments.find((e) => e.id === a.enrollment_id)?.portal_groups?.name}
                </span>
                <span dir="ltr" className="ms-2 font-medium text-navy-700/70">{a.session_date}</span>
                <span className={chip(a.present ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-red-50 text-red-600 ring-red-200")}>
                  {a.present ? "حاضر ✅" : "غايب ❌"}
                </span>
              </span>
              <button type="button" className={`${ghostCls} text-red-600`}
                onClick={() => void act(() => deleteAttendance(a.id), "اتمسح سجل الحضور")}>مسح</button>
            </li>
          ))}
        </ul>
      </section>

      {/* ---------- رسائل الطلاب ---------- */}
      <section className={cardCls}>
        <h2 className="text-xl font-extrabold text-navy-900">
          ✉️ رسائل الطلاب {unread > 0 && <span className="ms-1 rounded-full bg-brand-500 px-3 py-1 text-sm font-extrabold text-white">{unread} جديدة</span>}
        </h2>
        {messages.length === 0 && <p className="mt-3 font-medium text-navy-700/85">ما فيش رسائل لسه.</p>}
        <ul className="mt-4 space-y-3">
          {messages.map((m) => (
            <li key={m.id} className={`rounded-2xl p-4 ring-1 ${m.is_read ? "bg-[#fbfdff] ring-navy-100/70" : "bg-brand-50 ring-brand-100"}`}>
              <p className="font-extrabold text-navy-900">
                {m.profiles?.name || studentName(m.student_id)}
                <span className="ms-2 text-sm font-medium text-navy-700/70">
                  {new Date(m.created_at).toLocaleString("ar-EG")}
                </span>
              </p>
              <p className="mt-1 font-medium text-navy-800">{m.body}</p>
              {!m.is_read && (
                <button type="button" className={`${ghostCls} mt-3`}
                  onClick={() => void act(() => markMessageRead(m.id), "اتعلمت كمقروءة")}>
                  علمها كمقروءة
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
