"use client";
/**
 * إدارة التشغيل من الأدمن: نظرة عامة، وجداول الجروبات والطلاب والمدرسين
 * دايمًا ظاهرة، والإضافة/التعديل من مودال صغير بيفتح فوق الصفحة وبعد
 * الحفظ يقفل ويرجع للجدول. الحضور ورسائل الطلاب عند المدرس في بورتاله.
 * الداتابيز والوظائف زي ما هي بالظبط — التغيير في العرض بس.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { COURSES } from "@/data/courses";
import {
  fetchStudents, fetchTeachers, fetchAdmins, fetchGroups, fetchAllEnrollments, fetchAllAttendance,
  fetchAllPayments, fetchStudentPasswords, createStudentAccount, createTeacherAccount,
  updateStudentVisibility, updateProfile, deleteStudent,
  saveGroup, deleteGroup, createEnrollment, updateEnrollment, deleteEnrollment,
  savePayment, deletePayment,
  WEEK_DAYS, currentMonth, formatTime, groupSchedule, normalizeDay, normalizeTime,
  isTeacherProfile,
  type Profile, type PortalGroup, type Enrollment, type AttendanceRow,
  type Payment, type ScheduleSlot,
} from "@/lib/supabase/portal";

const inputCls = "w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-3.5 py-2.5 font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100";
const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";
const btnCls = "rounded-full bg-brand-500 px-6 py-2.5 font-extrabold text-white transition hover:bg-brand-600 disabled:opacity-50";
const ghostCls = "rounded-full bg-white px-4 py-2 font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400";
const smallCls = "rounded-[0.65rem] bg-white px-2.5 py-1 text-sm font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400";
const chip = (tone: string) => `ms-2 inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-extrabold ring-1 ${tone}`;
/** بادج الدور: حبة واحدة في سطر واحد دايمًا، ما بتتكسرش على سطرين أبدًا. */
const roleBadge = (tone: string, label: string) => (
  <span className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-[13px] font-extrabold leading-none ring-1 ${tone}`}>{label}</span>
);
/** قائمة جروبات مرتبة: كل جروب في سطر لوحده تحت اللي قبله، محاذاة ثابتة. */
const groupListCls = "flex min-w-52 flex-col items-stretch gap-1.5";
const groupItemCls = "flex items-center gap-1.5 whitespace-nowrap rounded-full bg-brand-50 px-3 py-1 text-[13px] font-extrabold text-brand-700 ring-1 ring-brand-100";
const payChip = (st: string, paid?: number, due?: number) =>
  st === "full" ? <span className={chip("bg-emerald-50 text-emerald-700 ring-emerald-200")}>كامل ✅</span>
  : st === "partial" ? <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>جزئي {Number(paid)}/{Number(due)}</span>
  : <span className={chip("bg-red-50 text-red-600 ring-red-200")}>لسه ما دفعش</span>;
const thCls = "bg-[#fbfdff] px-3 py-2.5 text-right text-[13px] font-extrabold text-navy-700/70";
const tdCls = "border-t border-navy-100/60 px-3 py-3 align-middle font-semibold text-navy-900";

type ModalKind = "group" | "student" | "teacher" | "enroll" | "payment" | null;

function Modal({ title, hint, onClose, children }: {
  title: string; hint?: string; onClose: () => void; children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-navy-900/40 p-4 sm:items-center"
      role="dialog" aria-modal="true" onClick={onClose}>
      <div className="w-full max-w-xl rounded-[1.6rem] bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-xl font-extrabold text-navy-900">{title}</h3>
          <button type="button" aria-label="إغلاق" onClick={onClose}
            className="rounded-[0.65rem] px-2.5 py-1 font-bold text-navy-700/70 ring-1 ring-navy-100 hover:ring-brand-400">✕</button>
        </div>
        {hint && <p className="mt-1 text-sm font-medium text-navy-700/85">{hint}</p>}
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

function TableHead({ title, query, setQuery, placeholder, addLabel, onAdd }: {
  title: string; query: string; setQuery: (v: string) => void;
  placeholder: string; addLabel: string; onAdd: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="text-xl font-extrabold text-navy-900">{title}</h2>
      <div className="flex flex-wrap items-center gap-2">
        <input className={`${inputCls} !w-56 !rounded-full`} placeholder={placeholder}
          value={query} onChange={(e) => setQuery(e.target.value)} />
        <button type="button" className={btnCls} onClick={onAdd}>{addLabel}</button>
      </div>
    </div>
  );
}

export default function PortalManager(
  { section = "operations" }: { section?: "overview" | "operations" | "teachers" },
) {
  const [students, setStudents] = useState<Profile[]>([]);
  const [teachers, setTeachers] = useState<Profile[]>([]);
  const [admins, setAdmins] = useState<Profile[]>([]);
  const [assignTeacherId, setAssignTeacherId] = useState("");
  const [teachersMissing, setTeachersMissing] = useState(false);
  const [groups, setGroups] = useState<PortalGroup[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [error, setError] = useState("");
  const [paymentsMissing, setPaymentsMissing] = useState(false);
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [passwordsMissing, setPasswordsMissing] = useState(false);
  const [passwordsError, setPasswordsError] = useState("");
  const [shownPw, setShownPw] = useState<Record<string, boolean>>({});
  const topRef = useRef<HTMLDivElement>(null);
  const [notice, setNotice] = useState("");
  const [modal, setModal] = useState<ModalKind>(null);
  const [groupQ, setGroupQ] = useState("");
  const [studentQ, setStudentQ] = useState("");
  const [teacherQ, setTeacherQ] = useState("");

  const [studentForm, setStudentForm] = useState({
    name: "", email: "", password: "", parent_name: "", parent_phone: "",
    group_id: "", payment_status: "partial" as "full" | "partial",
    amount_paid: "", amount_total: "1400", show_payment: true, is_teacher: false,
  });
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Profile | null>(null);
  const [groupForm, setGroupForm] = useState({
    id: "", name: "", course: COURSES[0].title, level: `Level 1 — ${COURSES[0].levels[0].title}`,
    schedule: [{ day: "السبت", time: "17:00" }] as ScheduleSlot[], session_link: "",
    teacher_id: "",
  });
  const [linkDrafts, setLinkDrafts] = useState<Record<string, string>>({});
  const [enrollForm, setEnrollForm] = useState({ student_id: "", group_id: "", payment_status: "partial" as "full" | "partial", amount_paid: "", amount_total: "1400", show_payment: true });
  const [payForm, setPayForm] = useState({ enrollment_id: "", month: currentMonth(), amount_due: "1400", amount_paid: "", status: "partial" as Payment["status"], note: "" });
  const [teacherForm, setTeacherForm] = useState({
    name: "", email: "", password: "", phone: "",
    is_teacher: true, make_admin: false,
  });
  const [creatingTeacher, setCreatingTeacher] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Profile | null>(null);

  const load = useCallback(async () => {
    const [s, t, adm, g, e, a, p, pw] = await Promise.allSettled([
      fetchStudents(), fetchTeachers(), fetchAdmins(), fetchGroups(), fetchAllEnrollments(),
      fetchAllAttendance(), fetchAllPayments(), fetchStudentPasswords(),
    ]);
    if (s.status === "fulfilled") setStudents(s.value);
    if (t.status === "fulfilled") { setTeachers(t.value); setTeachersMissing(false); }
    else setTeachersMissing(true);
    if (adm.status === "fulfilled") setAdmins(adm.value);
    if (g.status === "fulfilled") setGroups(g.value);
    if (e.status === "fulfilled") setEnrollments(e.value);
    if (a.status === "fulfilled") setAttendance(a.value);
    if (p.status === "fulfilled") { setPayments(p.value); setPaymentsMissing(false); }
    else setPaymentsMissing(true);
    if (pw.status === "fulfilled") { setPasswords(pw.value); setPasswordsMissing(false); setPasswordsError(""); }
    else {
      setPasswordsMissing(true);
      const raw = pw.reason instanceof Error ? pw.reason.message
        : (pw.reason as { message?: string; code?: string })?.message ?? String(pw.reason ?? "");
      const code = (pw.reason as { code?: string })?.code ?? "";
      setPasswordsError(
        /not-admin/i.test(raw)
          ? "حسابك الحالي مش متعلم كأدمن في قاعدة البيانات، فالدالة رفضت تجيب الباسوردات."
          : /permission denied|42501/i.test(raw + code)
            ? "صلاحيات دالة الباسوردات ناقصة في Supabase، أو أنت مش مسجل دخولك بإيميل الأدمن."
            : /does not exist|PGRST202|schema cache|404/i.test(raw + code)
              ? "دالة جلب الباسوردات لسه مش موجودة في Supabase."
              : /jwt|401|unauthorized|not authenticated/i.test(raw + code)
                ? "جلسة الدخول مش صالحة. سجل خروج وادخل تاني بإيميل وباسورد الأدمن."
                : `سبب الخطأ: ${raw || code || "غير معروف"}`,
      );
    }
    const coreFailed = [s, g, e].some((r) => r.status === "rejected");
    setError(coreFailed
      ? "في بيانات مش قادر أجيبها. اتأكد إنك مسجل دخولك كأدمن وإن ملفات إعداد البورتال اتشغلت في SQL Editor."
      : "");
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function act(fn: () => Promise<void>, ok: string): Promise<boolean> {
    try { await fn(); setNotice(ok); setError(""); await load(); return true; }
    catch (e) {
      setNotice("");
      const raw = e instanceof Error ? e.message
        : (e as { message?: string })?.message ?? "";
      setError(/is_teacher/i.test(raw)
        ? "صفة المدرس المزدوجة لسه ناقصة في Supabase. شغل ملف supabase/portal-update-5.sql مرة واحدة في SQL Editor وحدّث دالة create-student، وبعدين جرب تاني."
        : /teacher_id|sender_role|check constraint/i.test(raw)
        ? "جزء المدرسين لسه ناقص في Supabase. شغل ملف supabase/portal-update-3.sql وبعده supabase/portal-update-5.sql مرة واحدة في SQL Editor وحدّث دالة create-student، وبعدين جرب تاني."
        : /duplicate|unique/i.test(raw)
        ? "البيانات دي موجودة أصلًا: الطالب مشترك في الجروب ده قبل كده، فمش هيتسجل تاني. عدّل دفع الشهر من قسم الدفع الشهري."
        : /payments|schedule|schema cache|does not exist|relation/i.test(raw)
          ? "في جزء من إعداد البورتال لسه ناقص في Supabase. شغل ملف supabase/portal-update-1.sql مرة واحدة في SQL Editor وبعدين جرب تاني."
          : /permission|policy|row-level/i.test(raw)
            ? "صلاحياتك الحالية مش أدمن، فالحفظ اترفض. سجل خروج وادخل بإيميل الأدمن."
            : /[\u0600-\u06FF]/.test(raw) ? raw : "حصلت مشكلة، جرب تاني.");
      return false;
    }
  }
  const confirmDelete = (what: string, fn: () => Promise<void>, ok: string) => {
    if (window.confirm(`متأكد إنك عايز تمسح ${what}؟ الخطوة دي مش هينفع تتراجع عنها.`)) {
      void act(fn, ok);
    }
  };

  const studentName = (id: string) => students.find((s) => s.id === id)?.name || "طالب";
  const teacherName = (id?: string | null) => teachers.find((t) => t.id === id)?.name || "";
  const sessionsTaught = useCallback((teacherId: string, from: string, to: string) => {
    const groupOf = new Map(enrollments.map((e) => [e.id, e.group_id]));
    const teacherOfGroup = new Map(groups.map((g) => [g.id, g.teacher_id]));
    const seen = new Set<string>();
    for (const a of attendance) {
      if (a.session_date < from || a.session_date > to) continue;
      const gid = groupOf.get(a.enrollment_id);
      if (!gid) continue;
      const owner = a.teacher_id ?? teacherOfGroup.get(gid);
      if (owner === teacherId) seen.add(`${gid}|${a.session_date}`);
    }
    return seen.size;
  }, [attendance, enrollments, groups]);
  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - ((today.getDay() + 1) % 7));
  const weekEnd = new Date(weekStart); weekEnd.setDate(weekStart.getDate() + 6);
  const iso = (d: Date) => d.toISOString().slice(0, 10);
  const monthStart = `${currentMonth()}-01`;
  const monthEnd = `${currentMonth()}-31`;
  const month = currentMonth();
  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
  const paymentOf = useCallback((enrollmentId: string, m: string) =>
    payments.find((p) => p.enrollment_id === enrollmentId && p.month === m), [payments]);
  const missingThisMonth = enrollments.filter((e) => !paymentOf(e.id, month));
  const courseLevels = COURSES.find((c) => c.title === groupForm.course)?.levels ?? [];

  function resetGroupForm() {
    setGroupForm({
      id: "", name: "", course: COURSES[0].title,
      level: `Level 1 — ${COURSES[0].levels[0].title}`,
      schedule: [{ day: "السبت", time: "17:00" }], session_link: "", teacher_id: "",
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
      session_link: g.session_link, teacher_id: g.teacher_id ?? "",
    });
    setModal("group");
  }

  const monthPayments = payments.filter((x) => x.month === month);
  const collected = monthPayments.reduce((sum, x) => sum + Number(x.amount_paid || 0), 0);
  const dueTotal = monthPayments.reduce((sum, x) => sum + Number(x.amount_due || 0), 0);
  const payCounts = {
    full: monthPayments.filter((x) => x.status === "full").length,
    partial: monthPayments.filter((x) => x.status === "partial").length,
    unpaid: monthPayments.filter((x) => x.status === "unpaid").length,
  };
  const sessionsThisMonth = new Set(
    attendance.filter((a) => a.session_date >= monthStart && a.session_date <= monthEnd)
      .map((a) => `${a.enrollment_id}|${a.session_date}`),
  ).size;
  const statCard = (icon: string, label: string, value: string, hint: string) => (
    <div className="rounded-[1.6rem] bg-white p-5 shadow ring-1 ring-navy-100/70">
      <p className="text-3xl">{icon}</p>
      <p className="mt-2 text-3xl font-extrabold text-navy-900">{value}</p>
      <p className="mt-1 font-extrabold text-navy-800">{label}</p>
      <p className="mt-0.5 text-sm font-medium text-navy-700/75">{hint}</p>
    </div>
  );
  const passwordCell = (id: string) => (
    <span className="flex flex-wrap items-center gap-1.5 font-medium text-navy-700/85">
      🔑 {passwords[id]
        ? <>
            <span dir="ltr" className="font-extrabold text-navy-900">
              {shownPw[id] ? passwords[id] : "••••••••"}
            </span>
            <button type="button" className={smallCls}
              onClick={() => setShownPw({ ...shownPw, [id]: !shownPw[id] })}>
              {shownPw[id] ? "🙈 اخفي" : "👁️ اظهر"}
            </button>
            <button type="button" className={smallCls}
              onClick={() => void navigator.clipboard?.writeText(passwords[id])}>📋 نسخ</button>
          </>
        : <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>مش متسجل لسه</span>}
    </span>
  );
  const match = (q: string, ...parts: (string | undefined | null)[]) =>
    !q.trim() || parts.some((p) => p?.toLowerCase().includes(q.trim().toLowerCase()));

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
          ⚠️ باسوردات الطلاب لسه مش بتظهر. {passwordsError} الحل خطوة واحدة:
          شغل ملف supabase/fix-passwords.sql مرة واحدة في SQL Editor وبعدين حدّث الصفحة.
          باقي الأقسام شغالة عادي.
        </p>
      )}
      {teachersMissing && section !== "overview" && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
          ⚠️ جزء المدرسين لسه مش جاهز في Supabase. شغل ملف supabase/portal-update-5.sql
          مرة واحدة في SQL Editor وحدّث دالة create-student من ملفها. باقي الأقسام شغالة عادي.
        </p>
      )}
      {missingThisMonth.length > 0 && section === "operations" && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
          🔔 شهر جديد ({monthLabel}): لسه ما اتسجلش دفع الشهر ده لـ{" "}
          {missingThisMonth.map((e) => `${e.profiles?.name || studentName(e.student_id)} (${e.portal_groups?.name})`).join("، ")}.
          سجل دفعهم من زرار «تسجيل دفع شهر» تحت.
        </p>
      )}

      {section === "overview" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCard("🎓", "الطلاب", String(students.length), `${enrollments.length} اشتراك في الجروبات`)}
            {statCard("👥", "الجروبات", String(groups.length),
              `${groups.filter((g) => g.teacher_id).length} جروب له مدرس مسؤول`)}
            {statCard("👨‍🏫", "المدرسين", String(teachers.length),
              `${teachers.reduce((n, t) => n + sessionsTaught(t.id, monthStart, monthEnd), 0)} سيشن اتعلمت الشهر ده`)}
            {statCard("✅", "سيشنز الشهر", String(sessionsThisMonth),
              "جلسات حضور متعلمة من المدرسين")}
          </div>
          <section className={cardCls}>
            <h2 className="text-xl font-extrabold text-navy-900">💰 دفع شهر {monthLabel}</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-100">
                <p className="text-2xl font-extrabold text-emerald-700">{collected.toLocaleString("ar-EG")} ج.م</p>
                <p className="font-bold text-navy-800">اتحصّل لحد دلوقتي</p>
              </div>
              <div className="rounded-2xl bg-[#fbfdff] p-4 ring-1 ring-navy-100/70">
                <p className="text-2xl font-extrabold text-navy-900">{dueTotal.toLocaleString("ar-EG")} ج.م</p>
                <p className="font-bold text-navy-800">إجمالي المستحق المسجل</p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-100">
                <p className="text-2xl font-extrabold text-amber-700">
                  {Math.max(0, dueTotal - collected).toLocaleString("ar-EG")} ج.م
                </p>
                <p className="font-bold text-navy-800">لسه ما اتحصّلش</p>
              </div>
            </div>
            <p className="mt-4 flex flex-wrap items-center gap-2 font-bold text-navy-800">
              حالة الاشتراكات الشهر ده:
              <span className={chip("bg-emerald-50 text-emerald-700 ring-emerald-200")}>كامل ✅ {payCounts.full}</span>
              <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>جزئي {payCounts.partial}</span>
              <span className={chip("bg-red-50 text-red-600 ring-red-200")}>لسه ما دفعش {payCounts.unpaid}</span>
              {missingThisMonth.length > 0 && (
                <span className={chip("bg-red-50 text-red-600 ring-red-200")}>
                  لسه ما اتسجلش دفعهم ⚠️ {missingThisMonth.length}
                </span>
              )}
            </p>
          </section>
          <div className="grid gap-6 lg:grid-cols-2">
            <section className={cardCls}>
              <h2 className="text-xl font-extrabold text-navy-900">📚 الجروبات والطلاب لكل كورس</h2>
              <ul className="mt-4 divide-y divide-navy-100/70">
                {COURSES.map((c) => {
                  const courseGroups = groups.filter((g) => g.course === c.title);
                  const courseStudents = new Set(
                    enrollments.filter((e) => courseGroups.some((g) => g.id === e.group_id))
                      .map((e) => e.student_id),
                  ).size;
                  return (
                    <li key={c.slug} className="flex items-center justify-between py-3 font-bold text-navy-900">
                      <span>{c.title}</span>
                      <span className="font-medium text-navy-700/80">
                        {courseGroups.length} جروب · {courseStudents} طالب
                      </span>
                    </li>
                  );
                })}
              </ul>
            </section>
            <section className={cardCls}>
              <h2 className="text-xl font-extrabold text-navy-900">👨‍🏫 سيشنز المدرسين</h2>
              {teachers.length === 0
                ? <p className="mt-3 font-medium text-navy-700/85">لسه ما فيش مدرسين. ضيفهم من قسم المدرسين في القائمة الجانبية.</p>
                : (
                  <ul className="mt-4 divide-y divide-navy-100/70">
                    {teachers.map((t) => (
                      <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                        <span className="font-bold text-navy-900">{t.name}</span>
                        <span className="font-medium text-navy-700/85">
                          الأسبوع ده: <b className="text-navy-900">{sessionsTaught(t.id, iso(weekStart), iso(weekEnd))}</b>
                          {" · "}الشهر ده: <b className="text-navy-900">{sessionsTaught(t.id, monthStart, monthEnd)}</b> سيشن
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              <p className="mt-3 text-sm font-medium text-navy-700/75">
                العدد من جلسات الحضور اللي المدرس علّمها في بورتاله (جروب + تاريخ).
              </p>
            </section>
          </div>
        </>
      )}

      {section === "teachers" && (
        <section className={cardCls}>
          <TableHead title={`👨‍🏫 كل المدرسين (${teachers.length})`}
            query={teacherQ} setQuery={setTeacherQ} placeholder="🔍 ابحث باسم المدرس…"
            addLabel="＋ إضافة مدرس"
            onAdd={() => {
              setEditingTeacher(null);
              setTeacherForm({ name: "", email: "", password: "", phone: "", is_teacher: true, make_admin: false });
              setModal("teacher");
            }} />
          <p className="mt-1 font-medium text-navy-700/85">
            ضيف المدرس بحساب دخول خاص بيه، وبعدين عيّنه على الجروبات بتاعته من جدول
            الجروبات. هو يدخل البورتال كمدرس، يشوف جروباته وطلابه، ويعلّم الحضور
            والغياب ويرد على رسائل طلابه. الحساب يقدر يبقى مدرس وأدمن في نفس
            الوقت: عيّن صفة المدرس أو الأدمن أو شيلها من هنا، والتعيين قرارك أنت.
          </p>
          {(() => {
            const candidates = [...admins, ...students]
              .filter((c) => !isTeacherProfile(c));
            return candidates.length > 0 && (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-[#fbfdff] p-4 ring-1 ring-navy-100/70">
                <span className="font-extrabold text-navy-900">👨‍🏫 تعيين حساب موجود كمدرس كمان:</span>
                <select className={`${inputCls} !w-auto min-w-56 !py-2`} value={assignTeacherId}
                  onChange={(e) => setAssignTeacherId(e.target.value)}>
                  <option value="">اختار الحساب</option>
                  {candidates.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — {c.email} ({c.role === "admin" ? "أدمن" : "طالب"})
                    </option>
                  ))}
                </select>
                <button type="button" className={btnCls} disabled={!assignTeacherId}
                  onClick={() => void act(async () => {
                    await updateProfile(assignTeacherId, { is_teacher: true });
                    setAssignTeacherId("");
                  }, "اتعيّن الحساب كمدرس كمان ✅ هيظهر هنا وتقدر تعيّنه على جروبات")}>
                  عيّنه مدرس
                </button>
              </div>
            );
          })()}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-[15px]">
              <thead><tr>
                <th className={thCls}>المدرس</th><th className={thCls}>الإيميل · الموبايل</th>
                <th className={thCls}>الجروبات المسؤول عنها</th><th className={thCls}>عدد الطلاب</th>
                <th className={thCls}>سيشنز الأسبوع ده</th><th className={thCls}>سيشنز الشهر ده</th>
                <th className={thCls}>إجراءات</th>
              </tr></thead>
              <tbody>
                {teachers.filter((t) => match(teacherQ, t.name, t.email, t.parent_phone)).map((t) => {
                  const myGroups = groups.filter((g) => g.teacher_id === t.id);
                  const myStudents = new Set(enrollments
                    .filter((e) => myGroups.some((g) => g.id === e.group_id))
                    .map((e) => e.student_id)).size;
                  return (
                    <tr key={t.id}>
                      <td className={`${tdCls} min-w-48`}>
                        <span className="flex flex-col items-start gap-1.5">
                          <span className="font-extrabold">👨‍🏫 {t.name}</span>
                          <span className="flex flex-nowrap items-center gap-1.5">
                            {t.role === "admin" && roleBadge("bg-violet-50 text-violet-700 ring-violet-200", "🛡️ أدمن + مدرس")}
                            {t.role === "student" && roleBadge("bg-sky-50 text-sky-700 ring-sky-200", "🎓 طالب + مدرس")}
                            {t.role !== "admin" && t.role !== "student" && roleBadge("bg-brand-50 text-brand-700 ring-brand-100", "👨‍🏫 مدرس بس")}
                            {!t.user_id && roleBadge("bg-amber-50 text-amber-700 ring-amber-200", "لسه ما دخلش أول مرة")}
                          </span>
                          {passwordCell(t.id)}
                        </span>
                      </td>
                      <td className={tdCls}>
                        <span dir="ltr" className="font-medium text-navy-700/80">{t.email}</span>
                        {t.parent_phone && <span dir="ltr" className="block text-sm font-medium text-navy-700/70">{t.parent_phone}</span>}
                      </td>
                      <td className={tdCls}>
                        {myGroups.length === 0
                          ? <span className="font-medium text-navy-700/80">لسه مش متعين على أي جروب — عيّنه من جدول الجروبات</span>
                          : (
                            <span className={groupListCls}>
                              {myGroups.map((g) => (
                                <span key={g.id} className={groupItemCls}>
                                  👥 {g.course} — {g.name}
                                  <span className="ms-auto text-xs font-bold text-brand-700/70">
                                    {enrollments.filter((e) => e.group_id === g.id).length} طالب
                                  </span>
                                </span>
                              ))}
                            </span>
                          )}
                      </td>
                      <td className={tdCls}><b>{myStudents}</b> طالب</td>
                      <td className={tdCls}><b>{sessionsTaught(t.id, iso(weekStart), iso(weekEnd))}</b> سيشن</td>
                      <td className={tdCls}><b>{sessionsTaught(t.id, monthStart, monthEnd)}</b> سيشن</td>
                      <td className={`${tdCls} whitespace-nowrap`}>
                        <button type="button" className={smallCls}
                          onClick={() => {
                            setEditingTeacher(t);
                            setTeacherForm({
                              name: t.name, email: t.email, password: "", phone: t.parent_phone,
                              is_teacher: true, make_admin: t.role === "admin",
                            });
                            setModal("teacher");
                          }}>✏️ تعديل</button>{" "}
                        <button type="button" className={smallCls}
                          onClick={() => void act(
                            () => updateProfile(t.id, { is_teacher: false }),
                            `اتشالت صفة المدرس من «${t.name}» — الحساب نفسه والدور بتاعه زي ما هم`)}>
                          شيله من المدرسين</button>{" "}
                        {t.role !== "admin" && (
                          <button type="button" className={`${smallCls} text-red-600`}
                            onClick={() => confirmDelete(`المدرس «${t.name}»`, () => deleteStudent(t.id),
                              "اتمسح المدرس، وجروباته بقت من غير مدرس لحد ما تعيّن غيره")}>🗑️</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {teachers.length === 0 && (
                  <tr><td className={tdCls} colSpan={7}>لسه ما فيش مدرسين مسجلين — دوس «＋ إضافة مدرس».</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm font-medium text-navy-700/75">
            عدد السيشنز من جلسات الحضور اللي كل مدرس علّمها في بورتاله — جاهز لحساب
            المرتب آخر الشهر. حساب المرتب (بالسيشن ولا شهري) لسه ما اتقررش، فالمعروض العدد بس.
          </p>
        </section>
      )}

      {section === "operations" && (<>

      {/* ---------- جدول الجروبات ---------- */}
      <section className={cardCls}>
        <TableHead title={`👥 الجروبات (${groups.length})`}
          query={groupQ} setQuery={setGroupQ} placeholder="🔍 ابحث عن جروب أو كورس…"
          addLabel="＋ إضافة جروب"
          onAdd={() => { resetGroupForm(); setModal("group"); }} />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-[15px]">
            <thead><tr>
              <th className={thCls}>الجروب</th><th className={thCls}>الكورس · الليفل</th>
              <th className={thCls}>المدرس المسؤول</th><th className={thCls}>المواعيد</th>
              <th className={thCls}>الطلاب</th><th className={thCls}>لينك السيشن</th>
              <th className={thCls}>إجراءات</th>
            </tr></thead>
            <tbody>
              {groups.filter((g) => match(groupQ, g.name, g.course, g.level, teacherName(g.teacher_id))).map((g) => {
                const count = enrollments.filter((e) => e.group_id === g.id).length;
                return (
                  <tr key={g.id}>
                    <td className={`${tdCls} font-extrabold`}>{g.name}</td>
                    <td className={tdCls}>{g.course}<span className="block text-sm font-medium text-navy-700/70">{g.level}</span></td>
                    <td className={tdCls}>
                      <select className={`${inputCls} !w-auto min-w-44 !py-1.5`} value={g.teacher_id ?? ""}
                        onChange={(e) => void act(async () => {
                          const saved = await saveGroup({
                            id: g.id, name: g.name, teacher_id: e.target.value || null,
                          });
                          if (!saved.teacherSaved) {
                            throw new Error("تعيين المدرس محتاج ملف supabase/portal-update-5.sql يتشغل في SQL Editor الأول.");
                          }
                        }, e.target.value ? "اتعيّن المدرس على الجروب ✅" : "اتشال المدرس من الجروب")}>
                        <option value="">لسه ما فيش مدرس</option>
                        {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                      </select>
                      {g.teacher_id
                        ? <span className={chip("bg-emerald-50 text-emerald-700 ring-emerald-200")}>مسؤول عن الحضور والرسائل ✅</span>
                        : <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>⚠️ من غير مدرس</span>}
                    </td>
                    <td className={tdCls}>
                      {groupSchedule(g).length === 0
                        ? <span className="font-medium text-navy-700/80">لسه ما فيش مواعيد</span>
                        : (
                          <span className="flex min-w-48 flex-col items-stretch gap-1.5">
                            {groupSchedule(g).map((s, i) => {
                              const end = s.time ? (() => {
                                const [hh, mm] = s.time.split(":").map(Number);
                                const total = hh * 60 + mm + 90; // السيشن 90 دقيقة
                                return formatTime(`${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`);
                              })() : "";
                              return (
                                <span key={`${s.day}-${i}`} className="flex items-center gap-1.5 whitespace-nowrap rounded-full bg-navy-50 px-3 py-1 text-[13px] font-extrabold text-navy-800 ring-1 ring-navy-100">
                                  🗓️ {s.day}
                                  <span className="ms-auto text-xs font-bold text-navy-700/75">
                                    {s.time ? `${formatTime(s.time)} – ${end}` : "من غير ساعة"}
                                  </span>
                                </span>
                              );
                            })}
                          </span>
                        )}
                    </td>
                    <td className={tdCls}>
                      <b>{count}</b>/6
                      <span className="ms-2 inline-block h-[7px] w-20 overflow-hidden rounded-full bg-navy-100/70 align-middle">
                        <span className={`block h-full rounded-full ${count >= 6 ? "bg-red-600" : "bg-brand-500"}`}
                          style={{ width: `${Math.min(100, (count / 6) * 100)}%` }} />
                      </span>
                    </td>
                    <td className={tdCls}>
                      {g.session_link
                        ? <span className={chip("bg-blue-50 text-blue-700 ring-blue-200")}>🔗 موجود وظاهر للطلاب ✅</span>
                        : <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>لسه ما اتحطش</span>}
                      <span className="mt-1.5 flex items-center gap-1.5">
                        <input dir="ltr" className={`${inputCls} !w-44 !py-1.5 text-left text-sm`}
                          placeholder="رابط جلسة الجروب"
                          value={linkDrafts[g.id] ?? g.session_link}
                          onChange={(e) => setLinkDrafts({ ...linkDrafts, [g.id]: e.target.value })} />
                        <button type="button" className={smallCls}
                          onClick={() => void act(async () => {
                            await saveGroup({ id: g.id, name: g.name, session_link: (linkDrafts[g.id] ?? g.session_link).trim() });
                          }, "اتحفظ رابط الجلسة، وهيظهر لكل طلاب الجروب 🎟️")}>احفظ</button>
                      </span>
                    </td>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      <button type="button" className={smallCls} onClick={() => editGroup(g)}>✏️ تعديل</button>{" "}
                      <button type="button" className={`${smallCls} text-red-600`}
                        onClick={() => confirmDelete(`الجروب «${g.name}»`, () => deleteGroup(g.id), "اتمسح الجروب")}>🗑️</button>
                    </td>
                  </tr>
                );
              })}
              {groups.length === 0 && (
                <tr><td className={tdCls} colSpan={7}>لسه ما فيش جروبات — دوس «＋ إضافة جروب».</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* ---------- جدول الطلاب ---------- */}
      <section className={cardCls}>
        <TableHead title={`🎓 الطلاب (${students.length})`}
          query={studentQ} setQuery={setStudentQ} placeholder="🔍 ابحث باسم الطالب…"
          addLabel="＋ إضافة طالب"
          onAdd={() => { setEditingStudent(null); setModal("student"); }} />
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[900px] border-collapse text-[15px]">
            <thead><tr>
              <th className={thCls}>الطالب</th><th className={thCls}>الجروبات المشترك فيها</th>
              <th className={thCls}>موبايل ولي الأمر</th><th className={thCls}>الاشتراك الشهري</th>
              <th className={thCls}>حالة دفع {monthLabel}</th><th className={thCls}>الظهور</th>
              <th className={thCls}>إجراءات</th>
            </tr></thead>
            <tbody>
              {students.filter((s) => match(studentQ, s.name, s.email, s.parent_phone, s.parent_name)).map((s) => {
                const mine = enrollments.filter((e) => e.student_id === s.id);
                const monthly = mine.reduce((sum, e) =>
                  sum + Number(paymentOf(e.id, month)?.amount_due ?? e.amount_total ?? 0), 0);
                return (
                  <tr key={s.id}>
                    <td className={tdCls}>
                      <span className="font-extrabold">{s.name}</span>
                      {isTeacherProfile(s) && roleBadge("bg-sky-50 text-sky-700 ring-sky-200", "🎓 طالب + مدرس")}
                      {!s.user_id && <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>لسه ما دخلش أول مرة</span>}
                      <span dir="ltr" className="block text-sm font-medium text-navy-700/70">{s.email}</span>
                      <span className="mt-1 block">{passwordCell(s.id)}</span>
                    </td>
                    <td className={tdCls}>
                      {mine.length === 0
                        ? <span className="font-medium text-navy-700/80">لسه مش مشترك في أي جروب</span>
                        : (
                          <span className={groupListCls}>
                            {mine.map((e) => (
                              <span key={e.id} className={groupItemCls}>
                                👥 {e.portal_groups?.course} — {e.portal_groups?.name}
                              </span>
                            ))}
                          </span>
                        )}
                      <button type="button" className={`${smallCls} mt-2`}
                        onClick={() => {
                          setEnrollForm({ ...enrollForm, student_id: s.id, group_id: "" });
                          setModal("enroll");
                        }}>➕ ضيفه لجروب / كورس تاني</button>
                    </td>
                    <td className={tdCls}>
                      {s.parent_name && <span className="block font-medium">{s.parent_name}</span>}
                      <span dir="ltr" className="font-medium text-navy-700/80">{s.parent_phone || "—"}</span>
                    </td>
                    <td className={tdCls}>{mine.length ? `${monthly.toLocaleString("ar-EG")} ج.م` : "—"}</td>
                    <td className={tdCls}>
                      {mine.length === 0 ? "—" : (
                        <span className="flex min-w-44 flex-col items-stretch gap-1.5">
                          {mine.map((e) => {
                            const cur = paymentOf(e.id, month);
                            return (
                              <span key={e.id} className="flex items-center whitespace-nowrap">
                                <span className="text-sm font-medium text-navy-700/75">{e.portal_groups?.name}:</span>
                                {cur ? payChip(cur.status, cur.amount_paid, cur.amount_due)
                                  : <span className={chip("bg-red-50 text-red-600 ring-red-200")}>لسه ما اتسجلش ⚠️</span>}
                              </span>
                            );
                          })}
                        </span>
                      )}
                    </td>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      <label className="flex items-center gap-1.5 font-bold">
                        <input type="checkbox" checked={s.show_payment}
                          onChange={(e) => void act(() => updateStudentVisibility(s.id, { show_payment: e.target.checked }), "اتحدثت إعدادات الظهور")} />
                        إظهار الدفع
                      </label>
                      <label className="mt-1 flex items-center gap-1.5 font-bold">
                        <input type="checkbox" checked={s.show_attendance}
                          onChange={(e) => void act(() => updateStudentVisibility(s.id, { show_attendance: e.target.checked }), "اتحدثت إعدادات الظهور")} />
                        إظهار الحضور
                      </label>
                    </td>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      <button type="button" className={smallCls}
                        onClick={() => {
                          setEditingStudent(s);
                          setStudentForm({ ...studentForm, name: s.name, email: s.email,
                            parent_name: s.parent_name, parent_phone: s.parent_phone,
                            is_teacher: isTeacherProfile(s) });
                          setModal("student");
                        }}>✏️ تعديل</button>{" "}
                      <button type="button" className={`${smallCls} text-red-600`}
                        onClick={() => confirmDelete(`الطالب «${s.name}»`, () => deleteStudent(s.id), "اتمسح الطالب")}>🗑️</button>
                    </td>
                  </tr>
                );
              })}
              {students.length === 0 && (
                <tr><td className={tdCls} colSpan={7}>لسه ما فيش طلاب — دوس «＋ إضافة طالب».</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm font-medium text-navy-700/75">
          الطالب اللي يدخل جروب جديد بيبقى له اشتراك ودفع منفصل للجروب ده، وبيبان هنا في نفس الصف.
        </p>
      </section>

      {/* ---------- جدول الاشتراكات والدفع الشهري ---------- */}
      <section className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-navy-900">🧾 الاشتراكات والدفع الشهري</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={ghostCls} onClick={() => setModal("enroll")}>
              ➕ اشتراك في جروب تاني
            </button>
            <button type="button" className={btnCls} onClick={() => setModal("payment")}>
              💰 تسجيل / تعديل دفع شهر
            </button>
          </div>
        </div>
        <p className="mt-1 font-medium text-navy-700/85">
          كل اشتراك له دفع لوحده كل شهر، وأول ما شهر جديد يبدأ هتلاقي تنبيه فوق
          بأسماء اللي لسه ما اتسجلش دفعهم.
        </p>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-[15px]">
            <thead><tr>
              <th className={thCls}>الطالب</th><th className={thCls}>الجروب · الكورس</th>
              <th className={thCls}>دفع {monthLabel}</th><th className={thCls}>سجل الشهور</th>
              <th className={thCls}>إجراءات</th>
            </tr></thead>
            <tbody>
              {enrollments.map((e) => {
                const cur = paymentOf(e.id, month);
                const history = payments.filter((p) => p.enrollment_id === e.id);
                return (
                  <tr key={e.id}>
                    <td className={`${tdCls} font-extrabold`}>
                      {e.profiles?.name || studentName(e.student_id)}
                    </td>
                    <td className={tdCls}>{e.portal_groups?.name} · {e.portal_groups?.course}</td>
                    <td className={tdCls}>
                      {cur ? payChip(cur.status, cur.amount_paid, cur.amount_due)
                        : <span className={chip("bg-red-50 text-red-600 ring-red-200")}>لسه ما اتسجلش ⚠️</span>}
                    </td>
                    <td className={tdCls}>
                      {history.length === 0
                        ? <span className="font-medium text-navy-700/75">لسه ما فيش دفعات</span>
                        : history.map((p) => (
                            <span key={p.id} className="inline-flex items-center">
                              <span dir="ltr">{p.month}</span>:{payChip(p.status, p.amount_paid, p.amount_due)}
                              <button type="button" className="ms-1 font-bold text-red-500" title="مسح دفع الشهر ده"
                                onClick={() => confirmDelete(`دفع شهر ${p.month}`, () => deletePayment(p.id), "اتمسح دفع الشهر")}>✕</button>
                            </span>
                          ))}
                    </td>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      <button type="button" className={smallCls}
                        onClick={() => void act(() => updateEnrollment(e.id, { show_payment: !e.show_payment }), "اتحدثت إعدادات الظهور")}>
                        {e.show_payment ? "اخفي الدفع عن الطالب" : "اظهر الدفع للطالب"}
                      </button>{" "}
                      <button type="button" className={`${smallCls} text-red-600`}
                        onClick={() => confirmDelete("الاشتراك ده", () => deleteEnrollment(e.id), "اتمسح الاشتراك")}>🗑️ مسح الاشتراك</button>
                    </td>
                  </tr>
                );
              })}
              {enrollments.length === 0 && (
                <tr><td className={tdCls} colSpan={5}>لسه ما فيش اشتراكات.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      </>)}

      {/* ---------- مودال الجروب ---------- */}
      {modal === "group" && (
        <Modal title={groupForm.id ? "✏️ تعديل الجروب" : "👥 إضافة جروب جديد"}
          hint="املأ البيانات ودوس حفظ — الفورم هيقفل وترجع لجدول الجروبات."
          onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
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
            <select className={inputCls} value={groupForm.teacher_id}
              onChange={(e) => setGroupForm({ ...groupForm, teacher_id: e.target.value })}>
              <option value="">👨‍🏫 المدرس المسؤول (اختياري دلوقتي)</option>
              {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <p className="mt-4 font-extrabold text-navy-900">📅 مواعيد الجروب — كل يوم بساعته</p>
          <div className="mt-2 space-y-2">
            {groupForm.schedule.map((slot, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2">
                <select className={`${inputCls} !w-36`} value={slot.day}
                  onChange={(e) => setGroupForm({ ...groupForm, schedule: groupForm.schedule.map((s, j) => j === i ? { ...s, day: e.target.value } : s) })}>
                  {WEEK_DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
                <input type="time" className={`${inputCls} !w-36`} value={slot.time}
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
          <input className={`${inputCls} mt-4 text-left`} dir="ltr"
            placeholder="رابط الجلسة (اختياري دلوقتي — تقدر تحطه بعدين من جدول الجروبات)"
            value={groupForm.session_link}
            onChange={(e) => setGroupForm({ ...groupForm, session_link: e.target.value })} />
          {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button type="button" className={`${btnCls} flex-1`} disabled={!groupForm.name.trim()}
              onClick={() => void (async () => {
                const ok = await act(async () => {
                  const saved = await saveGroup({
                    id: groupForm.id || undefined, name: groupForm.name,
                    course: groupForm.course, level: groupForm.level,
                    schedule: groupForm.schedule,
                    days: groupForm.schedule.map((s) => s.day).join("، "),
                    session_time: groupForm.schedule[0] ? formatTime(groupForm.schedule[0].time) : "",
                    session_link: groupForm.session_link.trim(),
                    teacher_id: groupForm.teacher_id || null,
                  });
                  if (!saved.scheduleSaved || !saved.teacherSaved) {
                    throw new Error("اتحفظ الجروب، بس تعيين المدرس و/أو ساعات كل يوم لسه محتاجين ملفات supabase/portal-update-1.sql وportal-update-5.sql يتشغلوا في SQL Editor عشان يتسجلوا.");
                  }
                }, "اتحفظ الجروب بمواعيده ✅");
                if (ok) { resetGroupForm(); setModal(null); }
              })()}>
              💾 {groupForm.id ? "احفظ التعديل" : "حفظ الجروب"}
            </button>
            <button type="button" className={ghostCls} onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}

      {/* ---------- مودال الطالب ---------- */}
      {modal === "student" && (
        <Modal title={editingStudent ? "✏️ تعديل الطالب" : "🎓 إضافة طالب جديد"}
          hint={editingStudent
            ? "عدّل البيانات ودوس حفظ — الفورم هيقفل وترجع لجدول الطلاب."
            : "املأ البيانات ودوس حفظ — هيتعمل له حساب دخول للبورتال، واشتراكه في الجروب ودفع الشهر الحالي، والفورم هيقفل وترجع للجدول."}
          onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={inputCls} placeholder="اسم الطالب" value={studentForm.name}
              onChange={(e) => setStudentForm({ ...studentForm, name: e.target.value })} />
            <input className={`${inputCls} text-left`} dir="ltr" placeholder="إيميل الدخول"
              value={studentForm.email} disabled={Boolean(editingStudent)}
              onChange={(e) => setStudentForm({ ...studentForm, email: e.target.value })} />
            {!editingStudent && (
              <input className={`${inputCls} text-left`} dir="ltr" type="text"
                placeholder="باسورد الدخول (6 حروف على الأقل)" value={studentForm.password}
                onChange={(e) => setStudentForm({ ...studentForm, password: e.target.value })} />
            )}
            <input className={inputCls} placeholder="اسم ولي الأمر (اختياري)" value={studentForm.parent_name}
              onChange={(e) => setStudentForm({ ...studentForm, parent_name: e.target.value })} />
            <input className={`${inputCls} text-left`} dir="ltr" placeholder="موبايل ولي الأمر (اختياري)"
              value={studentForm.parent_phone}
              onChange={(e) => setStudentForm({ ...studentForm, parent_phone: e.target.value })} />
            {editingStudent && (
              <label className="flex items-center gap-2 font-bold text-navy-800">
                <input type="checkbox" checked={studentForm.is_teacher}
                  onChange={(e) => setStudentForm({ ...studentForm, is_teacher: e.target.checked })} />
                👨‍🏫 مدرس كمان (نفس الحساب يدخل البورتال كطالب وكمدرس)
              </label>
            )}
            {!editingStudent && (<>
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
              <input className={inputCls} type="number" placeholder="الاشتراك الشهري المستحق (ج.م)" value={studentForm.amount_total}
                onChange={(e) => setStudentForm({ ...studentForm, amount_total: e.target.value })} />
              <label className="flex items-center gap-2 font-bold text-navy-800">
                <input type="checkbox" checked={studentForm.show_payment}
                  onChange={(e) => setStudentForm({ ...studentForm, show_payment: e.target.checked })} />
                إظهار الدفع للطالب
              </label>
            </>)}
          </div>
          {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
          <div className="mt-5 flex gap-2">
            {editingStudent ? (
              <button type="button" className={`${btnCls} flex-1`} disabled={!studentForm.name.trim()}
                onClick={() => void (async () => {
                  const ok = await act(() => updateProfile(editingStudent.id, {
                    name: studentForm.name.trim(),
                    parent_name: studentForm.parent_name.trim(),
                    parent_phone: studentForm.parent_phone.trim(),
                    is_teacher: studentForm.is_teacher,
                  }), "اتحفظ تعديل الطالب ✅");
                  if (ok) { setEditingStudent(null); setModal(null); }
                })()}>💾 احفظ التعديل</button>
            ) : (
              <button type="button" className={`${btnCls} flex-1`}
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
                      group_id: "", payment_status: "partial", amount_paid: "", amount_total: "1400", show_payment: true, is_teacher: false,
                    });
                    await load();
                    setModal(null);
                  } catch (e) {
                    setNotice("");
                    setError(e instanceof Error ? e.message : "حصلت مشكلة، جرب تاني.");
                  } finally { setCreatingStudent(false); }
                })()}>
                {creatingStudent ? "بينشئ الحساب…" : "💾 حفظ الطالب"}
              </button>
            )}
            <button type="button" className={ghostCls} onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}

      {/* ---------- مودال المدرس ---------- */}
      {modal === "teacher" && (
        <Modal title={editingTeacher ? "✏️ تعديل المدرس" : "👨‍🏫 إضافة مدرس جديد"}
          hint="املأ البيانات ودوس حفظ — الفورم هيقفل وترجع لجدول المدرسين."
          onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={inputCls} placeholder="اسم المدرس" value={teacherForm.name}
              onChange={(e) => setTeacherForm({ ...teacherForm, name: e.target.value })} />
            <input className={`${inputCls} text-left`} dir="ltr" placeholder="إيميل الدخول"
              value={teacherForm.email} disabled={Boolean(editingTeacher)}
              onChange={(e) => setTeacherForm({ ...teacherForm, email: e.target.value })} />
            <input className={`${inputCls} text-left`} dir="ltr" type="text"
              placeholder={editingTeacher ? "الباسورد ما بيتغيرش من هنا" : "باسورد الدخول (6 حروف على الأقل)"}
              value={teacherForm.password} disabled={Boolean(editingTeacher)}
              onChange={(e) => setTeacherForm({ ...teacherForm, password: e.target.value })} />
            <input className={`${inputCls} text-left`} dir="ltr" placeholder="موبايل المدرس (اختياري)"
              value={teacherForm.phone}
              onChange={(e) => setTeacherForm({ ...teacherForm, phone: e.target.value })} />
            <label className="flex items-center gap-2 font-bold text-navy-800">
              <input type="checkbox" checked={teacherForm.is_teacher}
                onChange={(e) => setTeacherForm({ ...teacherForm, is_teacher: e.target.checked })} />
              👨‍🏫 مدرس (يظهر في جدول المدرسين ويتعيّن على جروبات)
            </label>
            <label className="flex items-center gap-2 font-bold text-navy-800">
              <input type="checkbox" checked={teacherForm.make_admin}
                onChange={(e) => setTeacherForm({ ...teacherForm, make_admin: e.target.checked })} />
              🛡️ أدمن كمان (نفس الحساب يدير الموقع كله ويدخل كمدرس)
            </label>
          </div>
          {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
          <div className="mt-5 flex gap-2">
            {editingTeacher ? (
              <button type="button" className={`${btnCls} flex-1`} disabled={!teacherForm.name.trim()}
                onClick={() => void (async () => {
                  const ok = await act(() => updateProfile(editingTeacher.id, {
                    name: teacherForm.name.trim(), parent_phone: teacherForm.phone.trim(),
                    is_teacher: teacherForm.is_teacher,
                    // الدور: أدمن لو اختار كده، وإلا يرجع مدرس بس —
                    // إلا لو كان طالب أصلًا فيفضل طالب + مدرس.
                    role: teacherForm.make_admin ? "admin"
                      : editingTeacher.role === "student" ? "student" : "teacher",
                  }), "اتحفظ تعديل المدرس ✅");
                  if (ok) {
                    setEditingTeacher(null);
                    setTeacherForm({ name: "", email: "", password: "", phone: "", is_teacher: true, make_admin: false });
                    setModal(null);
                  }
                })()}>💾 احفظ التعديل</button>
            ) : (
              <button type="button" className={`${btnCls} flex-1`}
                disabled={creatingTeacher || !teacherForm.name.trim() || !teacherForm.email.trim() || teacherForm.password.length < 6}
                onClick={() => void (async () => {
                  setCreatingTeacher(true);
                  try {
                    const msg = await createTeacherAccount({
                      name: teacherForm.name.trim(), email: teacherForm.email,
                      password: teacherForm.password, phone: teacherForm.phone.trim(),
                      make_admin: teacherForm.make_admin,
                    });
                    setNotice(msg); setError("");
                    setTeacherForm({ name: "", email: "", password: "", phone: "", is_teacher: true, make_admin: false });
                    await load();
                    setModal(null);
                  } catch (e) {
                    setNotice("");
                    setError(e instanceof Error ? e.message : "حصلت مشكلة، جرب تاني.");
                  } finally { setCreatingTeacher(false); }
                })()}>
                {creatingTeacher ? "بينشئ الحساب…" : "💾 حفظ المدرس"}
              </button>
            )}
            <button type="button" className={ghostCls} onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}

      {/* ---------- مودال الاشتراك في جروب تاني ---------- */}
      {modal === "enroll" && (
        <Modal title="🧾 اشتراك طالب في جروب / كورس تاني"
          hint="بيتضاف بنفس حسابه وباسورده من غير حساب جديد، وله اشتراك ودفع منفصل للجروب ده."
          onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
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
          {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button type="button" className={`${btnCls} flex-1`}
              disabled={!enrollForm.student_id || !enrollForm.group_id}
              onClick={() => void (async () => {
                const ok = await act(async () => {
                  if (enrollments.some((x) => x.student_id === enrollForm.student_id && x.group_id === enrollForm.group_id)) {
                    throw new Error("الطالب ده مشترك في الجروب ده أصلًا، فمش هيتسجل تاني. عدّل دفع الشهر من زرار تسجيل / تعديل دفع شهر.");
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
                }, "اتسجل الاشتراك ودفع الشهر ✅");
                if (ok) setModal(null);
              })()}>
              💾 ضيف الطالب للجروب وسجل دفع الشهر
            </button>
            <button type="button" className={ghostCls} onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}

      {/* ---------- مودال دفع شهر ---------- */}
      {modal === "payment" && (
        <Modal title="💰 تسجيل / تعديل دفع شهر"
          hint="اختار الطالب والجروب والشهر — لو الدفع متسجل قبل كده هيظهر وتقدر تعدّله."
          onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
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
          {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button type="button" className={`${btnCls} flex-1`}
              disabled={!payForm.enrollment_id || !payForm.month}
              onClick={() => void (async () => {
                const ok = await act(async () => {
                  const enr = enrollments.find((e) => e.id === payForm.enrollment_id);
                  if (!enr) throw new Error("no-enrollment");
                  await savePayment({
                    enrollment_id: enr.id, student_id: enr.student_id, month: payForm.month,
                    amount_due: Number(payForm.amount_due) || 0,
                    amount_paid: Number(payForm.amount_paid) || 0,
                    status: payForm.status, note: payForm.note,
                  });
                }, "اتحفظ دفع الشهر ✅");
                if (ok) setModal(null);
              })()}>
              💾 احفظ دفع الشهر
            </button>
            <button type="button" className={ghostCls} onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}
    </div>
  );
}
