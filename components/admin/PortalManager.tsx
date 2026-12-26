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
  fetchAllPayments, fetchStudentPasswords, fetchEnrollmentEvents, fetchExpenses,
  createStudentAccount, createTeacherAccount,
  updateStudentVisibility, updateProfile, deleteStudent,
  saveGroup, deleteGroup, createEnrollment, updateEnrollment, deleteEnrollment,
  exitEnrollment, reactivateEnrollment, isActiveEnrollment, paymentTypeLabel,
  formatInvoiceId, invoiceIdMatches, looksLikeInvoiceQuery, courseKeyOf,
  savePayment, deletePayment, saveExpense, deleteExpense, fetchTeacherReports,
  WEEK_DAYS, currentMonth, formatTime, groupSchedule, normalizeDay, normalizeTime,
  isTeacherProfile,
  type Profile, type PortalGroup, type Enrollment, type EnrollmentEvent, type AttendanceRow,
  type Payment, type ScheduleSlot, type Expense, type StudentReport,
} from "@/lib/supabase/portal";
import {
  downloadInvoicePdf, downloadInvoicePng, type InvoiceData,
  downloadSalaryInvoicePdf, downloadSalaryInvoicePng, salaryInvoiceId,
  type SalaryInvoiceData,
} from "@/lib/invoice";
import AdminReports from "@/components/admin/AdminReports";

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

type ModalKind = "group" | "student" | "teacher" | "enroll" | "payment" | "exit" | "history" | null;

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
  { section = "operations" }: { section?: "overview" | "operations" | "teachers" | "activity" | "payments" | "expenses" },
) {
  const [students, setStudents] = useState<Profile[]>([]);
  const [teachers, setTeachers] = useState<Profile[]>([]);
  const [admins, setAdmins] = useState<Profile[]>([]);
  const [assignTeacherId, setAssignTeacherId] = useState("");
  const [teachersMissing, setTeachersMissing] = useState(false);
  const [groups, setGroups] = useState<PortalGroup[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [enrollmentEvents, setEnrollmentEvents] = useState<EnrollmentEvent[]>([]);
  const [eventsMissing, setEventsMissing] = useState(false);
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
  const [teachersMonth, setTeachersMonth] = useState(currentMonth());
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [expensesMissing, setExpensesMissing] = useState(false);
  const [expensesMonth, setExpensesMonth] = useState(currentMonth());
  const [expenseForm, setExpenseForm] = useState({
    id: "", title: "", amount: "", expense_date: new Date().toISOString().slice(0, 10),
    category: "عام", note: "",
  });
  const [salaryCalc, setSalaryCalc] = useState<{
    teacherId: string; teacherName: string; month: string;
    sessions: number; rate: number; amount: number;
  } | null>(null);
  const [rateEdits, setRateEdits] = useState<Record<string, string>>({});
  const [openSessionsTeacher, setOpenSessionsTeacher] = useState("");
  const [reports, setReports] = useState<StudentReport[]>([]);
  const [reportsMissing, setReportsMissing] = useState(false);
  const [openReportsTeacher, setOpenReportsTeacher] = useState("");
  const [expenseQ, setExpenseQ] = useState("");
  const [activityQ, setActivityQ] = useState("");
  const [activityMonth, setActivityMonth] = useState("");
  const [payQ, setPayQ] = useState("");

  const [studentForm, setStudentForm] = useState({
    name: "", email: "", password: "", parent_name: "", parent_phone: "",
    group_id: "", payment_status: "partial" as "full" | "partial",
    amount_paid: "", amount_total: "1400", show_payment: true, is_teacher: false,
  });
  const [creatingStudent, setCreatingStudent] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Profile | null>(null);
  const [groupForm, setGroupForm] = useState({
    id: "", name: "", course: COURSES[0].title, level: `Level 1 — ${COURSES[0].levels[0].title}`,
    schedule: [{ day: "السبت", time: "17:00" }] as ScheduleSlot[],
    teacher_id: "",
  });
  const [openGroupMenu, setOpenGroupMenu] = useState("");
  const [enrollForm, setEnrollForm] = useState({ student_id: "", group_id: "" });
  const [payForm, setPayForm] = useState({ id: "", enrollment_id: "", month: currentMonth(), amount_due: "1400", amount_paid: "", status: "partial" as Payment["status"], note: "", payment_type: "monthly" as "monthly" | "session", session_date: "", sessions_count: "1" });
  const [paymentsMonth, setPaymentsMonth] = useState(currentMonth());
  const [exitTarget, setExitTarget] = useState<Enrollment | null>(null);
  const [exitForm, setExitForm] = useState({ month: currentMonth(), reason: "خلصت المستوى ورفضت المستوى اللي بعده", other: "" });
  const [historyStudent, setHistoryStudent] = useState<Profile | null>(null);
  const [teacherForm, setTeacherForm] = useState({
    name: "", email: "", password: "", phone: "",
    is_teacher: true, make_admin: false,
  });
  const [creatingTeacher, setCreatingTeacher] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Profile | null>(null);

  const load = useCallback(async () => {
    const [s, t, adm, g, e, a, p, pw, ev, ex, rp] = await Promise.allSettled([
      fetchStudents(), fetchTeachers(), fetchAdmins(), fetchGroups(), fetchAllEnrollments(),
      fetchAllAttendance(), fetchAllPayments(), fetchStudentPasswords(), fetchEnrollmentEvents(),
      fetchExpenses(), fetchTeacherReports(),
    ]);
    if (s.status === "fulfilled") setStudents(s.value);
    if (t.status === "fulfilled") { setTeachers(t.value); setTeachersMissing(false); }
    else setTeachersMissing(true);
    if (adm.status === "fulfilled") setAdmins(adm.value);
    if (g.status === "fulfilled") setGroups(g.value);
    if (e.status === "fulfilled") setEnrollments(e.value);
    if (ev.status === "fulfilled") { setEnrollmentEvents(ev.value); setEventsMissing(false); }
    else setEventsMissing(true);
    if (ex.status === "fulfilled") { setExpenses(ex.value); setExpensesMissing(false); }
    else setExpensesMissing(true);
    if (rp.status === "fulfilled") { setReports(rp.value); setReportsMissing(false); }
    else setReportsMissing(true);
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
      setError(/salary_no_seq|sequence/i.test(raw)
        ? "صلاحية ترقيم فاتورة المرتب ناقصة في Supabase. حدّث الصفحة وجرب تاني، ولو استمرت شغل ملف supabase/fix-expenses-admin.sql مرة واحدة."
        : /expenses|teacher_rate/i.test(raw)
        ? "النفقات والمرتبات محتاجة ملف supabase/portal-update-9.sql يتشغل مرة واحدة في SQL Editor، وبعدين جرب تاني."
        : /ended_month|end_reason|enrollment_events|status.*enrollments|column.*status/i.test(raw)
        ? "إخراج الطالب من الجروب محتاج ملف supabase/portal-update-6.sql يتشغل مرة واحدة في SQL Editor، وبعدين جرب تاني."
        : /is_teacher/i.test(raw)
        ? "صفة المدرس المزدوجة لسه ناقصة في Supabase. شغل ملف supabase/portal-update-5.sql مرة واحدة في SQL Editor وحدّث دالة create-student، وبعدين جرب تاني."
        : /teacher_id|sender_role|check constraint/i.test(raw)
        ? "جزء المدرسين لسه ناقص في Supabase. شغل ملف supabase/portal-update-3.sql وبعده supabase/portal-update-5.sql مرة واحدة في SQL Editor وحدّث دالة create-student، وبعدين جرب تاني."
        : /duplicate|unique/i.test(raw)
        ? "البيانات دي موجودة أصلًا: الطالب مشترك في الجروب ده قبل كده، فمش هيتسجل تاني. عدّل دفع الشهر من قسم الدفع الشهري."
        : /payments|schedule|schema cache|does not exist|relation/i.test(raw)
          ? "في جزء من إعداد البورتال لسه ناقص في Supabase. شغل ملف supabase/portal-update-1.sql مرة واحدة في SQL Editor وبعدين جرب تاني."
          : /permission|policy|row-level/i.test(raw)
            ? "صلاحياتك الحالية مش أدمن، فالحفظ اترفض. شغل ملف supabase/fix-expenses-admin.sql مرة واحدة في SQL Editor وبعدين حدّث الصفحة."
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
  /** فاتورة الدفعة: بياناتها من سجل الدفعة نفسه، جاهزة للتنزيل أي وقت. */
  const invoiceFor = (pay: Payment): InvoiceData => {
    const enr = enrollments.find((e) => e.id === pay.enrollment_id);
    const st = students.find((s) => s.id === pay.student_id);
    const isFirst = !payments.some((x) => x.enrollment_id === pay.enrollment_id
      && x.id !== pay.id && x.created_at < pay.created_at);
    const course = enr?.portal_groups?.course ?? "";
    const level = enr?.portal_groups?.level ?? "";
    return {
      paymentId: pay.id, invoiceNo: pay.invoice_no ?? null,
      invoiceCourse: pay.invoice_course ?? courseKeyOf(course), createdAt: pay.created_at,
      studentName: enr?.profiles?.name || st?.name || studentName(pay.student_id),
      studentEmail: enr?.profiles?.email || st?.email || "",
      groupName: enr?.portal_groups?.name ?? "",
      course, level,
      service: pay.payment_type === "session"
        ? `دفع بالسيشن${pay.sessions_count ? ` — ${pay.sessions_count} سيشن` : ""}${pay.session_date ? ` (${pay.session_date})` : ""} — ${course} ${level}`.trim()
        : `${isFirst ? "اشتراك كورس جديد" : "اشتراك شهري"} — ${course} ${level}`.trim(),
      paymentType: pay.payment_type === "session" ? "بالسيشن 🎟️" : "اشتراك شهري 🗓️",
      month: pay.month,
      amountDue: Number(pay.amount_due || 0), amountPaid: Number(pay.amount_paid || 0),
      status: pay.status, note: pay.note ?? "",
    };
  };
  const [invoiceBusy, setInvoiceBusy] = useState("");
  const grabInvoice = async (pay: Payment, kind: "pdf" | "png") => {
    setInvoiceBusy(`${pay.id}-${kind}`);
    try {
      if (kind === "pdf") await downloadInvoicePdf(invoiceFor(pay));
      else await downloadInvoicePng(invoiceFor(pay));
      setNotice("نزلت الفاتورة ✅"); setError("");
    } catch {
      setError("ما قدرتش أعمل الفاتورة، جرب تاني.");
    } finally { setInvoiceBusy(""); }
  };
  const invoiceBtns = (pay: Payment) => (
    <>
      <button type="button" className={smallCls} disabled={invoiceBusy.startsWith(pay.id)}
        title="تنزيل فاتورة الدفعة PDF"
        onClick={() => void grabInvoice(pay, "pdf")}>
        {invoiceBusy === `${pay.id}-pdf` ? "⏳" : "🧾 إنفويس PDF"}
      </button>{" "}
      <button type="button" className={smallCls} disabled={invoiceBusy.startsWith(pay.id)}
        title="تنزيل فاتورة الدفعة صورة PNG"
        onClick={() => void grabInvoice(pay, "png")}>
        {invoiceBusy === `${pay.id}-png` ? "⏳" : "🖼️ PNG"}
      </button>
    </>
  );
  /** رقم الفاتورة التسلسلي واضح جنب الدفعة، ودوسة تنسخه للبحث/الرد. */
  const invoiceIdOf = (pay: Payment) => formatInvoiceId(
    pay.invoice_course
      ?? courseKeyOf(enrollments.find((e) => e.id === pay.enrollment_id)?.portal_groups?.course),
    pay.invoice_no);
  const invoiceNoBadge = (pay: Payment) => pay.invoice_no == null
    ? <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>رقم الفاتورة لسه ما اتسجلش</span>
    : (
      <button type="button" title="نسخ رقم الفاتورة"
        className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-navy-900 px-3 py-1 text-[13px] font-extrabold leading-none text-white transition hover:bg-navy-700"
        onClick={() => {
          void navigator.clipboard?.writeText(invoiceIdOf(pay));
          setNotice(`اتنسخ رقم الفاتورة ${invoiceIdOf(pay)} 📋`);
        }}>
        🧾 <span dir="ltr">{invoiceIdOf(pay)}</span>
      </button>
    );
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
  /**
   * إحصائيات مدرس في شهر معين: السيشنز اللي علّم حضورها في الشهر ده
   * (جروب + تاريخ)، والطلاب اللي كانوا معاه في الشهر ده — من حضور
   * متعلم باسمه أو اشتراك في جروب من جروباته كان شغال في الشهر ده.
   */
  const teacherMonthStats = useCallback((teacherId: string, m: string) => {
    const groupOf = new Map(enrollments.map((e) => [e.id, e.group_id]));
    const teacherOfGroup = new Map(groups.map((g) => [g.id, g.teacher_id]));
    const sessions = new Set<string>();
    const sessionsByGroup = new Map<string, Set<string>>();
    const studentsInMonth = new Set<string>();
    for (const a of attendance) {
      if (!a.session_date.startsWith(m)) continue;
      const gid = groupOf.get(a.enrollment_id);
      if (!gid) continue;
      const owner = a.teacher_id ?? teacherOfGroup.get(gid);
      if (owner !== teacherId) continue;
      sessions.add(`${gid}|${a.session_date}`);
      if (!sessionsByGroup.has(gid)) sessionsByGroup.set(gid, new Set());
      sessionsByGroup.get(gid)!.add(a.session_date);
      studentsInMonth.add(a.student_id);
    }
    const myGroupIds = new Set(groups.filter((g) => g.teacher_id === teacherId).map((g) => g.id));
    for (const e of enrollments) {
      if (!myGroupIds.has(e.group_id)) continue;
      const joinedMonth = (e.created_at || "").slice(0, 7);
      const endedMonth = e.ended_month ?? (e.status === "ended" ? (e.ended_at || "").slice(0, 7) : "");
      if (joinedMonth && joinedMonth > m) continue;
      if (endedMonth && endedMonth < m) continue;
      studentsInMonth.add(e.student_id);
    }
    return {
      sessions: sessions.size,
      students: studentsInMonth,
      groupSessions: (gid: string) => sessionsByGroup.get(gid)?.size ?? 0,
    };
  }, [attendance, enrollments, groups]);
  /** سجل سيشنز مدرس في شهر: كل سيشن بتاريخها وجروبها وكورسها وعدد طلابها. */
  const teacherSessions = useCallback((teacherId: string, m: string) => {
    const enrOf = new Map(enrollments.map((e) => [e.id, e]));
    const groupOf = new Map(groups.map((g) => [g.id, g]));
    const byKey = new Map<string, {
      date: string; group: string; course: string; level: string; students: Set<string>;
    }>();
    for (const a of attendance) {
      if (!a.session_date.startsWith(m)) continue;
      const enr = enrOf.get(a.enrollment_id);
      if (!enr) continue;
      const g = groupOf.get(enr.group_id);
      const owner = a.teacher_id ?? g?.teacher_id;
      if (owner !== teacherId) continue;
      const key = `${enr.group_id}|${a.session_date}`;
      if (!byKey.has(key)) {
        byKey.set(key, {
          date: a.session_date, group: g?.name ?? "", course: g?.course ?? "",
          level: g?.level ?? "", students: new Set(),
        });
      }
      byKey.get(key)!.students.add(a.student_id);
    }
    return [...byKey.values()]
      .map((s) => ({ ...s, studentsCount: s.students.size }))
      .sort((x, y) => x.date.localeCompare(y.date) || x.group.localeCompare(y.group));
  }, [attendance, enrollments, groups]);
  /**
   * اكتمال تقارير مدرس في شهر: المتوقع = اشتراكات طلاب جروباته اللي كانت
   * شغالة في الشهر ده (تقرير لكل طالب × جروب). المنشور بس هو المكتمل،
   * والمسودة بتتسمى ناقصة. بيرجع الناقصين بالاسم والجروب والكورس.
   */
  const teacherReportsStatus = useCallback((teacherId: string, m: string) => {
    const myGroupIds = new Set(groups.filter((g) => g.teacher_id === teacherId).map((g) => g.id));
    const expected = enrollments.filter((e) => {
      if (!myGroupIds.has(e.group_id)) return false;
      const joinedMonth = (e.created_at || "").slice(0, 7);
      const endedMonth = e.ended_month ?? (e.status === "ended" ? (e.ended_at || "").slice(0, 7) : "");
      if (joinedMonth && joinedMonth > m) return false;
      if (endedMonth && endedMonth < m) return false;
      return true;
    });
    const mine = reports.filter((r) => r.teacher_id === teacherId && r.month === m);
    // تقرير متوقع لكل اشتراك (طالب × كورس/جروب): الطالب في كورسين = تقريرين.
    const rows = expected.map((e) => {
      const rep = mine.find((r) => r.enrollment_id === e.id)
        ?? mine.find((r) => r.student_id === e.student_id && r.group_id === e.group_id);
      const g = groups.find((x) => x.id === e.group_id);
      return {
        enrollmentId: e.id,
        student: students.find((x) => x.id === e.student_id)?.name || e.profiles?.name || "طالب",
        group: g?.name ?? "", course: g?.course ?? "", level: g?.level ?? "",
        draft: Boolean(rep) && !rep?.published, published: Boolean(rep?.published),
      };
    });
    const missing = rows.filter((x) => !x.published);
    const doneList = rows.filter((x) => x.published);
    return { expected: expected.length, done: doneList.length, missing, doneList };
  }, [reports, enrollments, groups, students]);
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
  /** تجميع دفعات اشتراك في شهر (شهري + بالسيشن) لحالة واحدة واضحة. */
  const monthAggregate = useCallback((enrollmentId: string, m: string) => {
    const rows = payments.filter((p) => p.enrollment_id === enrollmentId && p.month === m);
    if (!rows.length) return null;
    const due = rows.reduce((sum, p) => sum + Number(p.amount_due || 0), 0);
    const paid = rows.reduce((sum, p) => sum + Number(p.amount_paid || 0), 0);
    const status: Payment["status"] = paid <= 0 ? "unpaid"
      : due > 0 && paid >= due ? "full" : "partial";
    return { rows, due, paid, status };
  }, [payments]);
  const activeEnrollments = enrollments.filter(isActiveEnrollment);
  const endedEnrollments = enrollments.filter((e) => !isActiveEnrollment(e));
  const missingThisMonth = activeEnrollments.filter((e) => !paymentOf(e.id, month));
  const courseLevels = COURSES.find((c) => c.title === groupForm.course)?.levels ?? [];

  function resetGroupForm() {
    setGroupForm({
      id: "", name: "", course: COURSES[0].title,
      level: `Level 1 — ${COURSES[0].levels[0].title}`,
      schedule: [{ day: "السبت", time: "17:00" }], teacher_id: "",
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
      teacher_id: g.teacher_id ?? "",
    });
    setModal("group");
  }

  const monthPayments = payments.filter((x) => x.month === month);
  const collected = monthPayments.reduce((sum, x) => sum + Number(x.amount_paid || 0), 0);
  const dueTotal = monthPayments.reduce((sum, x) => sum + Number(x.amount_due || 0), 0);
  const payCounts = (() => {
    const counts = { full: 0, partial: 0, unpaid: 0 };
    for (const e of activeEnrollments) {
      const agg = monthAggregate(e.id, month);
      if (agg) counts[agg.status] += 1;
    }
    return counts;
  })();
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
      {eventsMissing && (section === "operations" || section === "activity") && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
          ⚠️ سجل إخراج الطلاب من الجروبات لسه مش جاهز في Supabase. شغل ملف
          supabase/portal-update-6.sql مرة واحدة في SQL Editor. باقي الأقسام شغالة عادي.
        </p>
      )}
      {payments.length > 0 && payments.some((x) => x.invoice_no == null)
        && (section === "payments" || section === "activity") && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
          ⚠️ أرقام الفواتير التسلسلية (Mindivora_Robotics_00001…) لسه ما اتسجلتش. شغل ملف
          supabase/portal-update-8.sql مرة واحدة في SQL Editor: الدفعات
          الموجودة هتترقم بترتيب إنشائها، وكل دفعة جديدة هتاخد الرقم اللي
          بعده تلقائيًا، وتقدر تبحث برقم الفاتورة. باقي الأقسام شغالة عادي.
        </p>
      )}
      {missingThisMonth.length > 0 && section === "payments" && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
          🔔 شهر جديد ({monthLabel}): لسه ما اتسجلش دفع الشهر ده لـ{" "}
          {missingThisMonth.map((e) => `${e.profiles?.name || studentName(e.student_id)} (${e.portal_groups?.name})`).join("، ")}.
          سجل دفعهم من زرار «💰 إضافة دفعة» تحت.
        </p>
      )}

      {section === "overview" && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {statCard("🎓", "الطلاب", String(students.length), `${activeEnrollments.length} اشتراك شغال في الجروبات`)}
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
                    activeEnrollments.filter((e) => courseGroups.some((g) => g.id === e.group_id))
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

      
      {section === "activity" && (() => {
        const months = [...new Set([
          ...enrollmentEvents.map((e) => e.event_month),
          ...payments.map((x) => x.month),
          ...attendance.map((a) => a.session_date.slice(0, 7)),
          ...enrollments.map((e) => e.created_at.slice(0, 7)),
          ...endedEnrollments.map((e) => e.ended_month ?? ""),
        ].filter(Boolean))].sort().reverse();
        const shown = students.filter((st) =>
          match(activityQ, st.name, st.email, st.parent_name, st.parent_phone)
          || payments.some((x) => x.student_id === st.id && invoiceIdMatches(activityQ, x.invoice_course, x.invoice_no)));
        const monthName = (m: string) =>
          new Date(`${m}-01T00:00:00`).toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
        return (
          <section className={cardCls}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-xl font-extrabold text-navy-900">📜 نشاط الطلاب</h2>
              <div className="flex flex-wrap items-center gap-2">
                <input className={`${inputCls} !w-80 !rounded-full`} placeholder="🔍 ابحث باسم الطالب أو رقم الفاتورة Mindivora_Robotics_00004…"
                  value={activityQ} onChange={(e) => setActivityQ(e.target.value)} />
                <select className={`${inputCls} !w-auto !rounded-full`} value={activityMonth}
                  onChange={(e) => setActivityMonth(e.target.value)}>
                  <option value="">كل الشهور</option>
                  {months.map((m) => <option key={m} value={m}>{monthName(m)} ({m})</option>)}
                </select>
              </div>
            </div>
            <p className="mt-1 font-medium text-navy-700/85">
              سجل كامل لكل طالب شهر بشهر: دخل جروب إمتى وخرج منه إمتى وليه،
              دفع كل شهر، والحضور والغياب لكل جروب. جدول الطلاب نفسه بسيط
              وبيبين الجروبات الحالية بس، والسجلات كلها هنا.
            </p>
            {shown.length === 0 && (
              <p className="mt-4 font-medium text-navy-700/80">ما فيش طلاب مطابقين للبحث.</p>
            )}
            <div className="mt-5 space-y-5">
              {shown.map((st) => {
                const mineActive = activeEnrollments.filter((e) => e.student_id === st.id);
                const myEvents = enrollmentEvents.filter((e) => e.student_id === st.id);
                // البحث برقم فاتورة يركز على الدفعة دي بس وشهرها.
                const invoiceSearch = looksLikeInvoiceQuery(activityQ);
                const myPayments = payments.filter((x) => x.student_id === st.id
                  && (!invoiceSearch || invoiceIdMatches(activityQ, x.invoice_course, x.invoice_no)));
                const myAttendance = attendance.filter((a) => a.student_id === st.id);
                const myMonths = [...new Set(invoiceSearch
                  ? myPayments.map((x) => x.month)
                  : [
                      ...myEvents.map((e) => e.event_month),
                      ...myPayments.map((x) => x.month),
                      ...myAttendance.map((a) => a.session_date.slice(0, 7)),
                    ])].filter((m) => !activityMonth || m === activityMonth).sort().reverse();
                return (
                  <article key={st.id} className="rounded-[1.4rem] bg-[#fbfdff] p-5 ring-1 ring-navy-100/70">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-lg font-extrabold text-navy-900">🎓 {st.name}</h3>
                      <span dir="ltr" className="text-sm font-medium text-navy-700/70">{st.email}</span>
                    </div>
                    <p className="mt-2 flex flex-wrap items-center gap-1.5 font-bold text-navy-800">
                      الاشتراكات الشغالة دلوقتي:
                      {mineActive.length === 0
                        ? <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>ما فيش اشتراك شغال</span>
                        : mineActive.map((e) => (
                            <span key={e.id} className={chip("bg-emerald-50 text-emerald-700 ring-emerald-200")}>
                              👥 {e.portal_groups?.course} — {e.portal_groups?.name} · {e.portal_groups?.level}
                            </span>
                          ))}
                    </p>
                    {myMonths.length === 0
                      ? <p className="mt-3 font-medium text-navy-700/80">ما فيش نشاط مسجل{activityMonth ? " في الشهر ده" : ""}.</p>
                      : myMonths.map((m) => {
                          const evs = myEvents.filter((e) => e.event_month === m)
                            .slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
                          const pays = myPayments.filter((x) => x.month === m);
                          const atts = myAttendance.filter((a) => a.session_date.startsWith(m));
                          const attByGroup = [...new Set(atts.map((a) => a.enrollment_id))].map((eid) => {
                            const rows = atts.filter((a) => a.enrollment_id === eid);
                            const enr = enrollments.find((e) => e.id === eid);
                            return {
                              eid, rows,
                              label: enr?.portal_groups
                                ? `${enr.portal_groups.course} — ${enr.portal_groups.name}`
                                : "جروب",
                              present: rows.filter((a) => a.present).length,
                            };
                          });
                          return (
                            <div key={m} className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-navy-100/60">
                              <p className="font-extrabold text-navy-900">
                                🗓️ {monthName(m)} <span dir="ltr" className="text-sm font-bold text-navy-700/60">({m})</span>
                              </p>
                              {evs.map((ev) => (
                                <p key={ev.id} className="mt-2 font-medium text-navy-800">
                                  <b className="text-navy-900">
                                    {ev.event_type === "joined" ? "➕ دخل جروب"
                                      : ev.event_type === "exited" ? "🚪 خرج من جروب" : "↩️ رجع لجروب"}
                                  </b>
                                  {" — "}{ev.course} · {ev.group_name} · {ev.level}
                                  {ev.reason ? ` · السبب: ${ev.reason}` : ""}
                                </p>
                              ))}
                              {pays.map((pay) => {
                                const enr = enrollments.find((e) => e.id === pay.enrollment_id);
                                return (
                                  <p key={pay.id} className="mt-2 flex flex-wrap items-center gap-1.5 font-medium text-navy-800">
                                    {invoiceNoBadge(pay)}
                                    💰 دفع {paymentTypeLabel(pay)} — {enr?.portal_groups?.name || "الجروب"}
                                    {enr?.portal_groups?.course ? ` · ${enr.portal_groups.course}` : ""}
                                    {pay.payment_type === "session" && pay.sessions_count ? ` · ${pay.sessions_count} سيشن` : ""}
                                    {pay.payment_type === "session" && pay.session_date ? <> · <span dir="ltr">{pay.session_date}</span></> : ""}:
                                    {payChip(pay.status, pay.amount_paid, pay.amount_due)}
                                    <span className="ms-2 text-sm text-navy-700/75">
                                      مدفوع {Number(pay.amount_paid).toLocaleString("ar-EG")} من {Number(pay.amount_due).toLocaleString("ar-EG")} ج.م
                                      {pay.note ? ` · ${pay.note}` : ""}
                                    </span>
                                    <span className="ms-2">{invoiceBtns(pay)}</span>
                                  </p>
                                );
                              })}
                              {attByGroup.map((g) => (
                                <p key={g.eid} className="mt-2 font-medium text-navy-800">
                                  ✅ حضور {g.label}: <b className="text-emerald-700">{g.present} حاضر</b>
                                  {" · "}<b className="text-red-600">{g.rows.length - g.present} غايب</b>
                                  <span className="text-sm text-navy-700/75"> من {g.rows.length} جلسة</span>
                                </p>
                              ))}
                            </div>
                          );
                        })}
                  </article>
                );
              })}
            </div>
          </section>
        );
      })()}
      {section === "activity" && <div className="mt-6"><AdminReports /></div>}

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
            const label = new Date(`${teachersMonth}-01T00:00:00`)
              .toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
            const all = teachers.map((t) => teacherMonthStats(t.id, teachersMonth));
            const totalSessions = all.reduce((n, s) => n + s.sessions, 0);
            return (
              <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-[#fbfdff] p-4 ring-1 ring-navy-100/70">
                <span className="font-extrabold text-navy-900">📅 سيشنز شهر:</span>
                <input type="month" aria-label="اختيار الشهر"
                  className={`${inputCls} !w-auto !rounded-full !py-2`}
                  value={teachersMonth}
                  onChange={(e) => setTeachersMonth(e.target.value || currentMonth())} />
                {teachersMonth !== currentMonth() && (
                  <button type="button" className={smallCls}
                    onClick={() => setTeachersMonth(currentMonth())}>الشهر الحالي</button>
                )}
                <span className={chip("bg-brand-50 text-brand-700 ring-brand-100")}>
                  {label}: {totalSessions} سيشن لكل المدرسين
                </span>
              </div>
            );
          })()}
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
                <th className={thCls}>الجروبات المسؤول عنها</th>
                <th className={thCls}>سيشنز الأسبوع ده</th>
                <th className={thCls}>سيشنز الشهر المختار</th>
                <th className={thCls}>سعر السيشن (ج.م)</th>
                <th className={thCls}>إجراءات</th>
              </tr></thead>
              <tbody>
                {teachers.filter((t) => match(teacherQ, t.name, t.email, t.parent_phone)).map((t) => {
                  const myGroups = groups.filter((g) => g.teacher_id === t.id);
                  const monthStats = teacherMonthStats(t.id, teachersMonth);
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
                                    {activeEnrollments.filter((e) => e.group_id === g.id).length} طالب
                                    {" · "}{monthStats.groupSessions(g.id)} سيشن في الشهر
                                  </span>
                                </span>
                              ))}
                            </span>
                          )}
                      </td>
                      <td className={tdCls}><b>{sessionsTaught(t.id, iso(weekStart), iso(weekEnd))}</b> سيشن</td>
                      <td className={tdCls}><b>{monthStats.sessions}</b> سيشن</td>
                      <td className={`${tdCls} whitespace-nowrap`}>
                        <span className="flex items-center gap-1.5">
                          <input type="number" min="0" inputMode="decimal" aria-label={`سعر سيشن ${t.name}`}
                            className={`${inputCls} !w-24 !px-2.5 !py-1.5 text-center`}
                            value={rateEdits[t.id] ?? String(t.teacher_rate ?? 0)}
                            onChange={(e) => setRateEdits({ ...rateEdits, [t.id]: e.target.value })} />
                          <button type="button" className={smallCls}
                            disabled={rateEdits[t.id] === undefined
                              || Number(rateEdits[t.id]) === Number(t.teacher_rate ?? 0)}
                            onClick={() => void act(async () => {
                              await updateProfile(t.id, {
                                teacher_rate: Math.max(0, Number(rateEdits[t.id]) || 0),
                              });
                              setRateEdits((r) => { const n = { ...r }; delete n[t.id]; return n; });
                            }, `اتحفظ سعر سيشن «${t.name}» ✅`)}>حفظ</button>
                        </span>
                      </td>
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
                  <tr><td className={tdCls} colSpan={8}>لسه ما فيش مدرسين مسجلين — دوس «＋ إضافة مدرس».</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-sm font-medium text-navy-700/75">
            عدد السيشنز من جلسات الحضور اللي كل مدرس علّمها في بورتاله في الشهر
            المختار فوق — اختار أي شهر تشوف عمل فيه كام سيشن وكان معاه كام طالب
            (طلاب جروباته الشغالين في الشهر ده أو اللي اتعلم لهم حضور معاه).
            جاهز لحساب المرتب آخر الشهر؛ حساب المرتب (بالسيشن ولا شهري) لسه ما
            اتقررش، فالمعروض العدد بس.
          </p>
        </section>
      )}

      {section === "expenses" && (() => {
        const money = (n: number) => `${Number(n || 0).toLocaleString("ar-EG")} ج.م`;
        const labelOf = (m: string) => new Date(`${m}-01T00:00:00`)
          .toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
        const monthOf = (x: Expense) => x.kind === "salary" && x.salary_month
          ? x.salary_month : x.expense_date.slice(0, 7);
        const monthExpenses = expenses.filter((x) => monthOf(x) === expensesMonth);
        const salaryIdOf = (x: Expense) => salaryInvoiceId(x.salary_no);
        const expenseMatches = (x: Expense) => {
          const q = expenseQ.trim().toLowerCase()
            .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
          if (!q) return true;
          const teacher = teachers.find((t) => t.id === x.teacher_id);
          const hay = [x.title, x.category, x.note, teacher?.name, teacher?.email,
            salaryIdOf(x), x.salary_no != null ? String(x.salary_no) : "",
            x.salary_no != null ? String(x.salary_no).padStart(5, "0") : "",
          ].join(" ").toLowerCase();
          return q.split(/\s+/).every((w) => hay.includes(w)
            || (w === "salary" && x.kind === "salary"));
        };
        const shownExpenses = expenseQ.trim()
          ? expenses.filter(expenseMatches) : monthExpenses;
        const salaryInvoiceFor = (x: Expense): SalaryInvoiceData => {
          const teacher = teachers.find((t) => t.id === x.teacher_id);
          const m = x.salary_month || x.expense_date.slice(0, 7);
          return {
            salaryNo: x.salary_no, createdAt: x.created_at,
            teacherName: teacher?.name || x.title.replace(/^مرتب\s+/, ""),
            teacherEmail: teacher?.email || "", month: m,
            sessions: x.teacher_id ? teacherSessions(x.teacher_id, m)
              .map((s) => ({ date: s.date, group: s.group, course: s.course })) : [],
            rate: Number(x.rate || 0), total: Number(x.amount || 0),
          };
        };
        const exportTeacherCsv = (t: Profile) => {
          const list = teacherSessions(t.id, expensesMonth);
          const rate = Number(t.teacher_rate ?? 0);
          const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
          const rows: (string | number)[][] = [
            ["المدرس", t.name], ["الإيميل", t.email], ["الشهر", expensesMonth],
            ["عدد السيشنز", list.length], ["سعر السيشن (ج.م)", rate],
            ["إجمالي المرتب (ج.م)", list.length * rate], [],
            ["#", "تاريخ السيشن", "الجروب", "الكورس", "المستوى", "عدد الطلاب"],
            ...list.map((x, i) => [i + 1, x.date, x.group, x.course, x.level, x.studentsCount]),
            [], ["الإجمالي", `${list.length} سيشن`, "", "", "", list.length * rate],
          ];
          const csv = "\uFEFF" + rows.map((r) => r.map(esc).join(",")).join("\r\n");
          const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
          const a = document.createElement("a");
          a.href = url;
          a.download = `Mindivora_Salary_${t.name.replace(/[^\p{L}\p{N}]+/gu, "-")}_${expensesMonth}.csv`;
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
          setNotice(`نزل شيت سيشنز «${t.name}» 📊 يفتح في Excel على طول`);
        };
        const salariesTotal = monthExpenses.filter((x) => x.kind === "salary")
          .reduce((n, x) => n + Number(x.amount || 0), 0);
        const otherTotal = monthExpenses.filter((x) => x.kind !== "salary")
          .reduce((n, x) => n + Number(x.amount || 0), 0);
        const byMonth = [...new Set(expenses.map(monthOf))].sort().reverse()
          .map((m) => ({
            month: m,
            total: expenses.filter((x) => monthOf(x) === m)
              .reduce((n, x) => n + Number(x.amount || 0), 0),
            salaries: expenses.filter((x) => monthOf(x) === m && x.kind === "salary")
              .reduce((n, x) => n + Number(x.amount || 0), 0),
          }));
        return (
          <div className="space-y-6">
            {reportsMissing && (
              <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
                ⚠️ تقارير الطلاب لسه مش متفعل في Supabase، فعمود اكتمال التقارير
                مش هيظهر صح. شغل ملف supabase/portal-update-10.sql مرة واحدة في SQL Editor.
              </p>
            )}
            {expensesMissing && (
              <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
                ⚠️ النفقات والمرتبات لسه مش جاهزة في Supabase. شغل ملف
                supabase/portal-update-9.sql مرة واحدة في SQL Editor وبعدين حدّث الصفحة.
              </p>
            )}
            <section className={cardCls}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-navy-900">💸 مرتبات المدرسين</h2>
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-navy-900">📅 شهر:</span>
                  <input type="month" aria-label="اختيار شهر المرتبات والنفقات"
                    className={`${inputCls} !w-auto !rounded-full !py-2`}
                    value={expensesMonth}
                    onChange={(e) => { setExpensesMonth(e.target.value || currentMonth()); setSalaryCalc(null); }} />
                  {expensesMonth !== currentMonth() && (
                    <button type="button" className={smallCls}
                      onClick={() => { setExpensesMonth(currentMonth()); setSalaryCalc(null); }}>الشهر الحالي</button>
                  )}
                </span>
              </div>
              <p className="mt-1 font-medium text-navy-700/85">
                مرتب كل مدرس = سيشنز الشهر المختار اللي علّم حضورها × سعر السيشن
                بتاعه (بيتعدل من جدول المدرسين). قبل ما تحسب أو تدفع، عمود
                «تقارير الشهر» بيبين المدرس رفع كام تقرير من تقارير طلابه،
                ومين بالظبط اللي لسه ناقص.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[980px] border-collapse text-[15px]">
                  <thead><tr>
                    <th className={thCls}>المدرس</th><th className={thCls}>سيشنز {labelOf(expensesMonth)}</th>
                    <th className={thCls}>📝 تقارير الشهر</th>
                    <th className={thCls}>سعر السيشن</th>
                    <th className={thCls}>المرتب المستحق</th><th className={thCls}>إجراءات</th>
                  </tr></thead>
                  <tbody>
                    {teachers.map((t) => {
                      const stats = teacherMonthStats(t.id, expensesMonth);
                      const rate = Number(t.teacher_rate ?? 0);
                      const paid = expenses.find((x) => x.kind === "salary"
                        && x.teacher_id === t.id && x.salary_month === expensesMonth);
                      const log = teacherSessions(t.id, expensesMonth);
                      const logOpen = openSessionsTeacher === t.id;
                      const repStatus = teacherReportsStatus(t.id, expensesMonth);
                      const repOpen = openReportsTeacher === t.id;
                      return (
                        <>
                        <tr key={t.id}>
                          <td className={tdCls}><span className="font-extrabold">👨‍🏫 {t.name}</span></td>
                          <td className={tdCls}><b>{stats.sessions}</b> سيشن</td>
                          <td className={tdCls}>
                            {repStatus.expected === 0
                              ? <span className="text-navy-700/70">ما فيش طلاب في جروباته الشهر ده</span>
                              : (<>
                                  {repStatus.missing.length === 0
                                    ? <span className={chip("bg-emerald-50 text-emerald-700 ring-emerald-200")}>
                                        كاملة ✅ {repStatus.done}/{repStatus.expected} تقرير منشور
                                      </span>
                                    : <span className={chip("bg-red-50 text-red-600 ring-red-200")}>
                                        ناقصة ⚠️ {repStatus.done}/{repStatus.expected} — فاضل {repStatus.missing.length}
                                      </span>}{" "}
                                  <button type="button" className={smallCls}
                                    onClick={() => setOpenReportsTeacher(repOpen ? "" : t.id)}>
                                    تفاصيل التقارير {repOpen ? "▴" : "▾"}
                                  </button>
                                </>)}
                          </td>
                          <td className={tdCls}>{rate > 0 ? money(rate) : <span className="text-amber-700">لسه ما اتحددش</span>}</td>
                          <td className={tdCls}><b>{money(stats.sessions * rate)}</b>
                            {paid && <span className={chip("bg-emerald-50 text-emerald-700 ring-emerald-200")}>
                              اتسجل كنفقة ✅ {money(Number(paid.amount))}
                            </span>}
                          </td>
                          <td className={`${tdCls} whitespace-nowrap`}>
                            <button type="button" className={btnCls}
                              onClick={() => setSalaryCalc({
                                teacherId: t.id, teacherName: t.name, month: expensesMonth,
                                sessions: stats.sessions, rate, amount: stats.sessions * rate,
                              })}>🧮 احسب المرتب</button>{" "}
                            <button type="button" className={smallCls}
                              onClick={() => setOpenSessionsTeacher(logOpen ? "" : t.id)}>
                              📋 سجل السيشنز {logOpen ? "▴" : "▾"}</button>{" "}
                            <button type="button" className={smallCls}
                              title="تنزيل شيت Excel/CSV بسيشنز المدرس في الشهر"
                              onClick={() => exportTeacherCsv(t)}>📊 إكسل</button>
                          </td>
                        </tr>
                        {repOpen && repStatus.expected > 0 && (
                          <tr key={`${t.id}-reports`}>
                            <td className={tdCls} colSpan={6}>
                              <p className="font-extrabold text-navy-900">
                                📝 تقارير {t.name} في {labelOf(expensesMonth)}: اترفع {repStatus.done} من {repStatus.expected} متوقع
                                (تقرير لكل طالب في كل كورس/جروب)
                              </p>
                              {repStatus.missing.length > 0 && (
                                <p className="mt-2 font-extrabold text-red-700">
                                  ⚠️ الناقص ({repStatus.missing.length}):
                                </p>
                              )}
                              <ul className="mt-2 divide-y divide-navy-100/70">
                                {repStatus.missing.map((x) => (
                                  <li key={x.enrollmentId}
                                    className="flex flex-wrap items-center justify-between gap-2 py-2 font-semibold text-navy-900">
                                    <span>🎓 {x.student}</span>
                                    <span className="font-medium text-navy-700/85">
                                      👥 {x.course} — جروب {x.group}{x.level ? ` · ${x.level}` : ""}
                                      {x.draft
                                        ? <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>مسودة لسه ما اتنشرتش</span>
                                        : <span className={chip("bg-red-50 text-red-600 ring-red-200")}>ما اتعملش خالص</span>}
                                    </span>
                                  </li>
                                ))}
                              </ul>
                              {repStatus.doneList.length > 0 && (<>
                                <p className="mt-3 font-extrabold text-emerald-700">
                                  ✅ اللي اتعمل واتنشر ({repStatus.doneList.length}):
                                </p>
                                <ul className="mt-1 divide-y divide-navy-100/70">
                                  {repStatus.doneList.map((x) => (
                                    <li key={x.enrollmentId}
                                      className="flex flex-wrap items-center justify-between gap-2 py-2 font-semibold text-navy-900">
                                      <span>🎓 {x.student}</span>
                                      <span className="font-medium text-navy-700/85">
                                        👥 {x.course} — جروب {x.group}{x.level ? ` · ${x.level}` : ""}
                                        <span className={chip("bg-emerald-50 text-emerald-700 ring-emerald-200")}>منشور ✅</span>
                                      </span>
                                    </li>
                                  ))}
                                </ul>
                              </>)}
                            </td>
                          </tr>
                        )}
                        {logOpen && (
                          <tr key={`${t.id}-log`}>
                            <td className={tdCls} colSpan={6}>
                              <p className="font-extrabold text-navy-900">
                                📋 سيشنز {t.name} في {labelOf(expensesMonth)} ({log.length} سيشن)
                              </p>
                              {log.length === 0
                                ? <p className="mt-1 font-medium text-navy-700/80">
                                    لسه ما فيش سيشنز متعلم حضورها في الشهر ده.
                                  </p>
                                : (
                                  <ul className="mt-2 divide-y divide-navy-100/70">
                                    {log.map((x, i) => (
                                      <li key={`${x.date}-${x.group}`}
                                        className="flex flex-wrap items-center justify-between gap-2 py-2 font-semibold text-navy-900">
                                        <span>{i + 1}. 📅 {x.date}</span>
                                        <span className="font-medium text-navy-700/85">
                                          👥 {x.course} — {x.group}
                                          {x.level ? ` · ${x.level}` : ""}
                                          {" · "}{x.studentsCount} طالب
                                        </span>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                            </td>
                          </tr>
                        )}
                        </>
                      );
                    })}
                    {teachers.length === 0 && (
                      <tr><td className={tdCls} colSpan={6}>لسه ما فيش مدرسين — ضيفهم من صفحة المدرسين.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              {salaryCalc && (
                <div className="mt-5 rounded-[1.4rem] bg-navy-900 p-5 text-white shadow">
                  <p className="font-bold text-white/75">
                    🧮 مرتب {salaryCalc.teacherName} — {labelOf(salaryCalc.month)}
                  </p>
                  <p className="mt-2 text-2xl font-extrabold" dir="rtl">
                    {salaryCalc.sessions} سيشن × {money(salaryCalc.rate)} =
                  </p>
                  <p className="mt-1 text-4xl font-extrabold text-brand-400">
                    {money(salaryCalc.amount)}
                  </p>
                  {salaryCalc.rate <= 0 && (
                    <p className="mt-2 font-bold text-amber-300">
                      ⚠️ سعر السيشن لسه صفر — حدده الأول من جدول المدرسين.
                    </p>
                  )}
                  {(() => {
                    const rs = teacherReportsStatus(salaryCalc.teacherId, salaryCalc.month);
                    return rs.expected > 0 && rs.missing.length > 0 ? (
                      <div className="mt-3 rounded-2xl bg-red-500/15 p-3 ring-1 ring-red-400/40">
                        <p className="font-extrabold text-red-200">
                          ⚠️ قبل الدفع: تقارير الشهر ناقصة — اتنشر {rs.done} من {rs.expected}،
                          وفاضل {rs.missing.length}:
                        </p>
                        <ul className="mt-1 font-semibold text-white/90">
                          {rs.missing.map((x) => (
                            <li key={x.enrollmentId}>
                              • {x.student} — {x.course} · جروب {x.group}
                              {x.draft ? " (مسودة لسه ما اتنشرتش)" : " (ما اتعملش)"}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : rs.expected > 0 ? (
                      <p className="mt-3 font-extrabold text-emerald-300">
                        ✅ تقارير الشهر كاملة: {rs.done}/{rs.expected} تقرير منشور.
                      </p>
                    ) : null;
                  })()}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button type="button" className={btnCls} disabled={salaryCalc.amount <= 0}
                      onClick={() => { void (async () => {
                        // بوابة المرتب: تقارير المدرس الشهرية لازم تكتمل الأول.
                        try {
                          const reps = await fetchTeacherReports();
                          const myGroupIds = new Set(groups
                            .filter((g) => g.teacher_id === salaryCalc.teacherId).map((g) => g.id));
                          const expected = enrollments.filter((e) =>
                            isActiveEnrollment(e) && myGroupIds.has(e.group_id));
                          const missing = expected.filter((e) => !reps.some((r) =>
                            r.enrollment_id === e.id && r.month === salaryCalc.month && r.published));
                          if (missing.length > 0) {
                            const names = missing.map((e) => {
                              const g = groups.find((x) => x.id === e.group_id);
                              const st = students.find((x) => x.id === e.student_id)?.name || "طالب";
                              return `• ${st} — ${g?.course ?? ""} · جروب ${g?.name ?? ""}`;
                            }).join("\n");
                            if (!window.confirm(
                              `⚠️ تقارير «${salaryCalc.teacherName}» لشهر ${labelOf(salaryCalc.month)} لسه ناقصة: ` +
                              `${missing.length} من ${expected.length} تقرير ما اتنشروش:\n${names}\n\n` +
                              `الأفضل المدرس يخلص تقاريره الأول. تدفع المرتب برضه؟`)) return;
                          }
                        } catch {
                          if (!window.confirm(
                            "⚠️ ما قدرتش أتحقق من اكتمال تقارير المدرس (جدول التقارير لسه مش متفعل؟ " +
                            "شغل supabase/portal-update-10.sql). تدفع المرتب برضه؟")) return;
                        }
                        const dup = expenses.some((x) => x.kind === "salary"
                          && x.teacher_id === salaryCalc.teacherId
                          && x.salary_month === salaryCalc.month);
                        if (dup && !window.confirm(
                          `مرتب «${salaryCalc.teacherName}» لشهر ${labelOf(salaryCalc.month)} متسجل كنفقة قبل كده. تسجله مرة تانية؟`)) return;
                        void act(async () => {
                          await saveExpense({
                            title: `مرتب ${salaryCalc.teacherName} — ${labelOf(salaryCalc.month)}`,
                            amount: salaryCalc.amount,
                            expense_date: new Date().toISOString().slice(0, 10),
                            category: "مرتبات", kind: "salary",
                            teacher_id: salaryCalc.teacherId,
                            salary_month: salaryCalc.month,
                            sessions_count: salaryCalc.sessions, rate: salaryCalc.rate,
                            note: `${salaryCalc.sessions} سيشن × ${salaryCalc.rate} ج.م`,
                          });
                          setSalaryCalc(null);
                        }, `اتسجل مرتب «${salaryCalc.teacherName}» كنفقة ✅`);
                      })(); }}>💸 ادفعها كنفقة</button>
                    <button type="button" className={ghostCls} onClick={() => setSalaryCalc(null)}>إلغاء</button>
                  </div>
                </div>
              )}
            </section>

            <section className={cardCls}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-extrabold text-navy-900">
                  🧾 نفقات {labelOf(expensesMonth)}
                </h2>
                <input className={`${inputCls} !w-80 !rounded-full`}
                  placeholder="🔍 ابحث برقم فاتورة المرتب Mindivora_Salary_00001 أو اسم المدرس…"
                  value={expenseQ} onChange={(e) => setExpenseQ(e.target.value)} />
              </div>
              {expenseQ.trim() && (
                <p className="mt-2 font-bold text-navy-800">
                  نتائج البحث في كل الشهور: {shownExpenses.length} نفقة
                  بإجمالي {money(shownExpenses.reduce((n, x) => n + Number(x.amount || 0), 0))}
                </p>
              )}
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-red-50 p-4 ring-1 ring-red-100">
                  <p className="text-2xl font-extrabold text-red-700">{money(salariesTotal + otherTotal)}</p>
                  <p className="font-bold text-navy-800">إجمالي نفقات الشهر</p>
                </div>
                <div className="rounded-2xl bg-violet-50 p-4 ring-1 ring-violet-100">
                  <p className="text-2xl font-extrabold text-violet-700">{money(salariesTotal)}</p>
                  <p className="font-bold text-navy-800">منها مرتبات مدرسين</p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-100">
                  <p className="text-2xl font-extrabold text-amber-700">{money(otherTotal)}</p>
                  <p className="font-bold text-navy-800">نفقات تانية</p>
                </div>
              </div>

              <form className="mt-5 grid gap-3 rounded-2xl bg-[#fbfdff] p-4 ring-1 ring-navy-100/70 sm:grid-cols-2 lg:grid-cols-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!expenseForm.title.trim() || !(Number(expenseForm.amount) > 0)) {
                    setError("اكتب عنوان النفقة ومبلغ أكبر من صفر."); return;
                  }
                  void act(async () => {
                    await saveExpense({
                      id: expenseForm.id || undefined,
                      title: expenseForm.title.trim(),
                      amount: Number(expenseForm.amount),
                      expense_date: expenseForm.expense_date,
                      category: expenseForm.category.trim() || "عام",
                      note: expenseForm.note.trim(), kind: "expense",
                    });
                    setExpenseForm({
                      id: "", title: "", amount: "",
                      expense_date: new Date().toISOString().slice(0, 10),
                      category: "عام", note: "",
                    });
                  }, expenseForm.id ? "اتعدلت النفقة ✅" : "اتسجلت النفقة ✅");
                }}>
                <label className="font-bold text-navy-800">عنوان النفقة
                  <input className={`${inputCls} mt-1`} placeholder="مثال: إعلان فيسبوك"
                    value={expenseForm.title}
                    onChange={(e) => setExpenseForm({ ...expenseForm, title: e.target.value })} />
                </label>
                <label className="font-bold text-navy-800">المبلغ (ج.م)
                  <input className={`${inputCls} mt-1`} type="number" min="0" inputMode="decimal"
                    placeholder="0" value={expenseForm.amount}
                    onChange={(e) => setExpenseForm({ ...expenseForm, amount: e.target.value })} />
                </label>
                <label className="font-bold text-navy-800">التاريخ
                  <input className={`${inputCls} mt-1`} type="date" value={expenseForm.expense_date}
                    onChange={(e) => setExpenseForm({ ...expenseForm, expense_date: e.target.value })} />
                </label>
                <label className="font-bold text-navy-800">التصنيف
                  <input className={`${inputCls} mt-1`} placeholder="عام / تسويق / أدوات…"
                    value={expenseForm.category}
                    onChange={(e) => setExpenseForm({ ...expenseForm, category: e.target.value })} />
                </label>
                <label className="font-bold text-navy-800">ملحوظة
                  <input className={`${inputCls} mt-1`} placeholder="اختياري"
                    value={expenseForm.note}
                    onChange={(e) => setExpenseForm({ ...expenseForm, note: e.target.value })} />
                </label>
                <span className="flex items-end gap-2">
                  <button type="submit" className={btnCls}>
                    {expenseForm.id ? "💾 حفظ التعديل" : "＋ إضافة نفقة"}
                  </button>
                  {expenseForm.id && (
                    <button type="button" className={ghostCls}
                      onClick={() => setExpenseForm({
                        id: "", title: "", amount: "",
                        expense_date: new Date().toISOString().slice(0, 10),
                        category: "عام", note: "",
                      })}>إلغاء</button>
                  )}
                </span>
              </form>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[720px] border-collapse text-[15px]">
                  <thead><tr>
                    <th className={thCls}>النفقة</th><th className={thCls}>التصنيف</th>
                    <th className={thCls}>التاريخ</th><th className={thCls}>المبلغ</th>
                    <th className={thCls}>إجراءات</th>
                  </tr></thead>
                  <tbody>
                    {shownExpenses.map((x) => (
                      <tr key={x.id}>
                        <td className={tdCls}>
                          <span className="font-extrabold">
                            {x.kind === "salary" ? "💸 " : "🧾 "}{x.title}
                          </span>
                          {x.note && <span className="block text-sm font-medium text-navy-700/75">{x.note}</span>}
                          {x.kind === "salary" && (
                            <button type="button" title="نسخ رقم فاتورة المرتب"
                              className="mt-1 inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-navy-900 px-3 py-1 text-[13px] font-extrabold leading-none text-white transition hover:bg-navy-700"
                              onClick={() => {
                                void navigator.clipboard?.writeText(salaryIdOf(x));
                                setNotice(`اتنسخ رقم فاتورة المرتب ${salaryIdOf(x)} 📋`);
                              }}>
                              🧾 <span dir="ltr">{salaryIdOf(x)}</span>
                            </button>
                          )}
                        </td>
                        <td className={tdCls}>{x.category}</td>
                        <td className={tdCls}>{x.expense_date}</td>
                        <td className={tdCls}><b>{money(Number(x.amount))}</b></td>
                        <td className={`${tdCls} whitespace-nowrap`}>
                          {x.kind === "salary" && (<>
                            <button type="button" className={smallCls}
                              title="تنزيل فاتورة المرتب PDF"
                              onClick={() => void downloadSalaryInvoicePdf(salaryInvoiceFor(x))
                                .then(() => setNotice("نزلت فاتورة المرتب ✅"))
                                .catch(() => setError("ما قدرتش أعمل فاتورة المرتب، جرب تاني."))}>
                              🧾 إنفويس PDF</button>{" "}
                            <button type="button" className={smallCls}
                              title="تنزيل فاتورة المرتب صورة PNG"
                              onClick={() => void downloadSalaryInvoicePng(salaryInvoiceFor(x))
                                .then(() => setNotice("نزلت فاتورة المرتب ✅"))
                                .catch(() => setError("ما قدرتش أعمل فاتورة المرتب، جرب تاني."))}>
                              🖼️ PNG</button>{" "}
                          </>)}
                          {x.kind !== "salary" && (
                            <button type="button" className={smallCls}
                              onClick={() => setExpenseForm({
                                id: x.id, title: x.title, amount: String(x.amount),
                                expense_date: x.expense_date, category: x.category, note: x.note ?? "",
                              })}>✏️ تعديل</button>
                          )}{" "}
                          <button type="button" className={`${smallCls} text-red-600`}
                            onClick={() => confirmDelete(`النفقة «${x.title}»`,
                              () => deleteExpense(x.id), "اتمسحت النفقة")}>🗑️</button>
                        </td>
                      </tr>
                    ))}
                    {shownExpenses.length === 0 && (
                      <tr><td className={tdCls} colSpan={5}>
                        لسه ما فيش نفقات مسجلة في {labelOf(expensesMonth)}.
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>

              {byMonth.length > 0 && (
                <>
                  <h3 className="mt-6 font-extrabold text-navy-900">📅 النفقات شهر بشهر</h3>
                  <ul className="mt-2 divide-y divide-navy-100/70">
                    {byMonth.map((r) => (
                      <li key={r.month}>
                        <button type="button"
                          className="flex w-full flex-wrap items-center justify-between gap-2 py-2.5 text-start font-bold text-navy-900 hover:text-brand-600"
                          onClick={() => { setExpensesMonth(r.month); setSalaryCalc(null); }}>
                          <span>{labelOf(r.month)} ({r.month})</span>
                          <span className="font-medium text-navy-700/85">
                            الإجمالي <b className="text-navy-900">{money(r.total)}</b>
                            {" · "}مرتبات {money(r.salaries)}
                            {" · "}تانية {money(r.total - r.salaries)}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </section>
          </div>
        );
      })()}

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
              <th className={thCls}>الطلاب</th>
              <th className={thCls}>إجراءات</th>
            </tr></thead>
            <tbody>
              {groups.filter((g) => match(groupQ, g.name, g.course, g.level, teacherName(g.teacher_id))).map((g) => {
                const count = activeEnrollments.filter((e) => e.group_id === g.id).length;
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
                    <td className={`${tdCls} whitespace-nowrap`}>
                      <button type="button" className={smallCls} onClick={() => editGroup(g)}>✏️ تعديل</button>{" "}
                      <button type="button" className={`${smallCls} text-red-600`}
                        onClick={() => confirmDelete(`الجروب «${g.name}»`, () => deleteGroup(g.id), "اتمسح الجروب")}>🗑️</button>
                    </td>
                  </tr>
                );
              })}
              {groups.length === 0 && (
                <tr><td className={tdCls} colSpan={6}>لسه ما فيش جروبات — دوس «＋ إضافة جروب».</td></tr>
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
              <th className={thCls}>ولي الأمر</th><th className={thCls}>الاشتراك الشهري</th>
              <th className={thCls}>الظهور</th>
              <th className={thCls}>إجراءات</th>
            </tr></thead>
            <tbody>
              {students.filter((s) => match(studentQ, s.name, s.email, s.parent_phone, s.parent_name)).map((s) => {
                const mine = activeEnrollments.filter((e) => e.student_id === s.id);
                const mineEnded = endedEnrollments.filter((e) => e.student_id === s.id);
                const monthly = mine.reduce((sum, e) =>
                  sum + Number(monthAggregate(e.id, month)?.due ?? e.amount_total ?? 0), 0);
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
                              <span key={e.id} className="flex flex-col items-stretch gap-1">
                                <button type="button" aria-expanded={openGroupMenu === e.id}
                                  className={`${groupItemCls} justify-between text-start transition hover:bg-brand-100`}
                                  onClick={() => setOpenGroupMenu(openGroupMenu === e.id ? "" : e.id)}>
                                  <span>👥 {e.portal_groups?.course} — {e.portal_groups?.name}</span>
                                  <span aria-hidden="true">▾</span>
                                </button>
                                {openGroupMenu === e.id && (
                                  <span className="flex flex-col items-stretch rounded-2xl bg-white p-1.5 ring-1 ring-navy-100">
                                    <button type="button" className={`${smallCls} text-start text-red-600`}
                                      onClick={() => {
                                        setOpenGroupMenu("");
                                        setExitTarget(e);
                                        setExitForm({ month: currentMonth(), reason: "خلصت المستوى ورفضت المستوى اللي بعده", other: "" });
                                        setModal("exit");
                                      }}>🚪 إخراج من الجروب</button>
                                  </span>
                                )}
                              </span>
                            ))}
                          </span>
                        )}
                      {mineEnded.length > 0 && (
                        <span className="mt-2 block text-sm font-bold text-navy-700/75">
                          خرج من {mineEnded.length} جروب قبل كده — التفاصيل في سجل الطالب
                        </span>
                      )}
                      <span className="mt-2 flex flex-wrap gap-1.5">
                        <button type="button" className={smallCls}
                          onClick={() => {
                            setEnrollForm({ ...enrollForm, student_id: s.id, group_id: "" });
                            setModal("enroll");
                          }}>➕ ضيفه لجروب / كورس تاني</button>
                        <button type="button" className={smallCls}
                          onClick={() => { setHistoryStudent(s); setModal("history"); }}>
                          📜 سجل الطالب</button>
                      </span>
                    </td>
                    <td className={tdCls}>
                      <span className="block font-extrabold">{s.parent_name || "—"}</span>
                      <span dir="ltr" className="block font-medium text-navy-700/80">{s.parent_phone || "—"}</span>
                    </td>
                    <td className={tdCls}>{mine.length ? `${monthly.toLocaleString("ar-EG")} ج.م` : "—"}</td>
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
                <tr><td className={tdCls} colSpan={6}>لسه ما فيش طلاب — دوس «＋ إضافة طالب».</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm font-medium text-navy-700/75">
          الطالب اللي يدخل جروب جديد بيبان هنا في نفس الصف، والدفع بتاعه بيتسجل من قسم «الاشتراكات والدفع».
        </p>
      </section>

      </>)}

      {section === "payments" && (<>
      {/* ---------- الاشتراكات والدفع: صفحة مستقلة ---------- */}
      <section className={cardCls}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold text-navy-900">🧾 الاشتراكات والدفع</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input className={`${inputCls} !w-96 max-w-full !rounded-full !py-2`}
              placeholder="🔍 ابحث برقم الفاتورة Mindivora_Robotics_00004 أو اسم الطالب…"
              value={payQ} onChange={(e) => setPayQ(e.target.value)} />
            <input type="month" className={`${inputCls} !w-auto !rounded-full !py-2`}
              value={paymentsMonth} onChange={(e) => setPaymentsMonth(e.target.value || currentMonth())} />
            <button type="button" className={btnCls}
              onClick={() => {
                setPayForm({ id: "", enrollment_id: "", month: paymentsMonth, amount_due: "1400", amount_paid: "", status: "partial", note: "", payment_type: "monthly", session_date: "", sessions_count: "1" });
                setModal("payment");
              }}>
              💰 إضافة دفعة
            </button>
          </div>
        </div>
        <p className="mt-1 font-medium text-navy-700/85">
          كل دفعة لها رقم فاتورة تسلسلي واضح ومتسجل بشكله الرسمي
          (Mindivora_Robotics_00001، Mindivora_Robotics_00002… والترقيم
          لكل كورس لوحده)
          وهو نفس الرقم اللي على الإنفويس. ولي الأمر قال «أنا دفعت»؟ ابحث
          برقم الفاتورة أو اسم الطالب فوق — البحث بيدور في كل الشهور مش
          الشهر المعروض بس. وكل دفعة مربوطة بجروب وكورس معين ونوعها باين:
          شهري أو بالسيشن، كاملة أو جزئية. اختار الشهر وشوف اتدفع إيه فيه
          لكل طالب وجروب، وضيف أو عدّل أي دفعة بنفسك. وجنب كل دفعة زرار
          «🧾 إنفويس» ينزّل فاتورتها PDF أو صورة وقت ما تحب — الفاتورة
          بتتولد من بيانات الدفعة نفسها، وموجودة كمان جنب كل دفعة في
          «📜 نشاط الطلاب».
        </p>
        {(() => {
          const viewLabel = new Date(`${paymentsMonth}-01T00:00:00`)
            .toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
          // البحث برقم الفاتورة/الطالب بيدور في كل الشهور، مش الشهر المعروض بس.
          const searching = payQ.trim().length > 0;
          const payMatches = (pay: Payment) => {
            const enr = enrollments.find((e) => e.id === pay.enrollment_id);
            const st = students.find((s) => s.id === pay.student_id);
            return invoiceIdMatches(payQ, pay.invoice_course ?? enr?.portal_groups?.course, pay.invoice_no)
              || match(payQ, enr?.profiles?.name, st?.name, enr?.profiles?.email,
                       st?.email, st?.parent_name, st?.parent_phone,
                       enr?.portal_groups?.name, enr?.portal_groups?.course);
          };
          const viewPayments = payments
            .filter((x) => searching ? payMatches(x) : x.month === paymentsMonth)
            .slice().sort((a, b) => (a.invoice_no ?? 0) - (b.invoice_no ?? 0)
              || a.created_at.localeCompare(b.created_at));
          const viewDue = viewPayments.reduce((sum, x) => sum + Number(x.amount_due || 0), 0);
          const viewPaid = viewPayments.reduce((sum, x) => sum + Number(x.amount_paid || 0), 0);
          const missing = searching ? []
            : activeEnrollments.filter((e) => !monthAggregate(e.id, paymentsMonth));
          const openEdit = (pay: Payment) => {
            setPayForm({
              id: pay.id, enrollment_id: pay.enrollment_id, month: pay.month,
              amount_due: String(pay.amount_due), amount_paid: String(pay.amount_paid),
              status: pay.status, note: pay.note ?? "",
              payment_type: pay.payment_type === "session" ? "session" : "monthly",
              session_date: pay.session_date ?? "",
              sessions_count: String(pay.sessions_count || 1),
            });
            setModal("payment");
          };
          return (
            <>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-100">
                  <p className="text-2xl font-extrabold text-emerald-700">{viewPaid.toLocaleString("ar-EG")} ج.م</p>
                  <p className="font-bold text-navy-800">{searching ? "اتدفع في نتائج البحث" : `اتدفع في ${viewLabel}`}</p>
                </div>
                <div className="rounded-2xl bg-[#fbfdff] p-4 ring-1 ring-navy-100/70">
                  <p className="text-2xl font-extrabold text-navy-900">{viewDue.toLocaleString("ar-EG")} ج.م</p>
                  <p className="font-bold text-navy-800">إجمالي المستحق المسجل</p>
                </div>
                <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-100">
                  <p className="text-2xl font-extrabold text-amber-700">{Math.max(0, viewDue - viewPaid).toLocaleString("ar-EG")} ج.م</p>
                  <p className="font-bold text-navy-800">لسه ما اتدفعش</p>
                </div>
              </div>
              {searching && (
                <p className="mt-4 flex flex-wrap items-center gap-2 font-bold text-navy-800">
                  🔍 نتائج البحث عن «{payQ.trim()}» في كل الشهور: {viewPayments.length} دفعة.
                  <button type="button" className={smallCls} onClick={() => setPayQ("")}>✖ امسح البحث</button>
                </p>
              )}
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[1020px] border-collapse text-[15px]">
                  <thead><tr>
                    <th className={thCls}>رقم الفاتورة</th>
                    <th className={thCls}>الطالب</th><th className={thCls}>الجروب · الكورس · الليفل</th>
                    <th className={thCls}>نوع الدفع</th><th className={thCls}>المستحق / المدفوع</th>
                    <th className={thCls}>الحالة</th><th className={thCls}>إجراءات</th>
                  </tr></thead>
                  <tbody>
                    {viewPayments.map((pay) => {
                      const enr = enrollments.find((e) => e.id === pay.enrollment_id);
                      return (
                        <tr key={pay.id}>
                          <td className={tdCls}>
                            {invoiceNoBadge(pay)}
                            <span dir="ltr" className="block text-sm font-medium text-navy-700/70">{pay.month}</span>
                          </td>
                          <td className={`${tdCls} font-extrabold`}>
                            {enr?.profiles?.name || studentName(pay.student_id)}
                            {!isActiveEnrollment(enr) && (
                              <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>خرج من الجروب</span>
                            )}
                          </td>
                          <td className={tdCls}>
                            {enr?.portal_groups?.name} · {enr?.portal_groups?.course}
                            <span className="block text-sm font-medium text-navy-700/70">{enr?.portal_groups?.level}</span>
                          </td>
                          <td className={tdCls}>
                            <span className={chip(pay.payment_type === "session"
                              ? "bg-violet-50 text-violet-700 ring-violet-200"
                              : "bg-sky-50 text-sky-700 ring-sky-200")}>
                              {pay.payment_type === "session" ? "🎟️ بالسيشن" : "🗓️ شهري"}
                            </span>
                            {pay.payment_type === "session" && (
                              <span className="block text-sm font-medium text-navy-700/75">
                                {pay.sessions_count ? `${pay.sessions_count} سيشن` : ""}
                                {pay.session_date ? <> · <span dir="ltr">{pay.session_date}</span></> : ""}
                              </span>
                            )}
                            {pay.note && <span className="block text-sm font-medium text-navy-700/75">{pay.note}</span>}
                          </td>
                          <td className={tdCls}>
                            <b>{Number(pay.amount_paid).toLocaleString("ar-EG")}</b>
                            {" من "}{Number(pay.amount_due).toLocaleString("ar-EG")} ج.م
                            {Number(pay.amount_due) > Number(pay.amount_paid) && (
                              <span className="block text-sm font-bold text-amber-700">
                                المتبقي {(Number(pay.amount_due) - Number(pay.amount_paid)).toLocaleString("ar-EG")} ج.م
                              </span>
                            )}
                          </td>
                          <td className={tdCls}>{payChip(pay.status, pay.amount_paid, pay.amount_due)}</td>
                          <td className={`${tdCls} whitespace-nowrap`}>
                            {invoiceBtns(pay)}{" "}
                            <button type="button" className={smallCls} onClick={() => openEdit(pay)}>✏️ تعديل</button>{" "}
                            <button type="button" className={`${smallCls} text-red-600`}
                              onClick={() => confirmDelete("الدفعة دي", () => deletePayment(pay.id), "اتمسحت الدفعة")}>🗑️</button>
                          </td>
                        </tr>
                      );
                    })}
                    {missing.map((e) => (
                      <tr key={`missing-${e.id}`} className="bg-red-50/40">
                        <td className={tdCls}>—</td>
                        <td className={`${tdCls} font-extrabold`}>{e.profiles?.name || studentName(e.student_id)}</td>
                        <td className={tdCls}>
                          {e.portal_groups?.name} · {e.portal_groups?.course}
                          <span className="block text-sm font-medium text-navy-700/70">{e.portal_groups?.level}</span>
                        </td>
                        <td className={tdCls}>—</td>
                        <td className={tdCls}>—</td>
                        <td className={tdCls}>
                          <span className={chip("bg-red-50 text-red-600 ring-red-200")}>لسه ما اتسجلش دفع {viewLabel} ⚠️</span>
                        </td>
                        <td className={`${tdCls} whitespace-nowrap`}>
                          <button type="button" className={smallCls}
                            onClick={() => {
                              setPayForm({ id: "", enrollment_id: e.id, month: paymentsMonth, amount_due: String(e.amount_total || 1400), amount_paid: "", status: "partial", note: "", payment_type: "monthly", session_date: "", sessions_count: "1" });
                              setModal("payment");
                            }}>💰 سجل دفعة</button>
                        </td>
                      </tr>
                    ))}
                    {viewPayments.length === 0 && missing.length === 0 && (
                      <tr><td className={tdCls} colSpan={7}>
                        {searching
                          ? `ما فيش دفعة برقم الفاتورة أو الاسم «${payQ.trim()}» في أي شهر. اتأكد من الرقم — شكله Mindivora_Robotics_00004.`
                          : `ما فيش دفعات ولا اشتراكات شغالة في ${viewLabel}.`}
                      </td></tr>
                    )}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-sm font-medium text-navy-700/75">
                إظهار الدفع للطالب من صف الطالب في «الطلاب والجروبات»، وسجل كل الشهور في «📜 نشاط الطلاب».
              </p>
            </>
          );
        })()}
      </section>
      </>)}

      {section === "operations" && (<>
      {/* ---------- سجل اللي خرجوا من الجروبات ---------- */}
      {endedEnrollments.length > 0 && (
        <section className={cardCls}>
          <h2 className="text-xl font-extrabold text-navy-900">📜 خرجوا من الجروبات ({endedEnrollments.length})</h2>
          <p className="mt-1 font-medium text-navy-700/85">
            اشتراكات منتهية محفوظة في السجل بالحضور والدفع بتوعها، ومش بتظهر في
            الجروبات النشطة ولا تنبيهات الدفع. الرجوع لنفس الجروب بيتنشط من هنا
            أو من «ضيفه لجروب» عند الطالب.
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-[15px]">
              <thead><tr>
                <th className={thCls}>الطالب</th><th className={thCls}>الجروب · الكورس · الليفل</th>
                <th className={thCls}>خرج في شهر</th><th className={thCls}>سبب الخروج</th>
                <th className={thCls}>إجراءات</th>
              </tr></thead>
              <tbody>
                {endedEnrollments.map((e) => (
                  <tr key={e.id}>
                    <td className={`${tdCls} font-extrabold`}>{e.profiles?.name || studentName(e.student_id)}</td>
                    <td className={tdCls}>
                      {e.portal_groups?.name} · {e.portal_groups?.course}
                      <span className="block text-sm font-medium text-navy-700/70">{e.portal_groups?.level}</span>
                    </td>
                    <td className={tdCls}><span dir="ltr">{e.ended_month || "—"}</span></td>
                    <td className={tdCls}>{e.end_reason || "—"}</td>
                    <td className={`${tdCls} whitespace-nowrap`}>
                      <button type="button" className={smallCls}
                        onClick={() => {
                          const stu = students.find((x) => x.id === e.student_id);
                          if (stu) { setHistoryStudent(stu); setModal("history"); }
                        }}>📜 سجل الطالب</button>{" "}
                      <button type="button" className={smallCls}
                        onClick={() => void act(() => reactivateEnrollment(e.id, {
                          payment_status: e.payment_status, amount_paid: e.amount_paid,
                          amount_total: e.amount_total, show_payment: e.show_payment,
                        }), "رجع الطالب للجروب والاشتراك اتنشط ✅")}>
                        ↩️ رجّعه للجروب</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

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

      {/* ---------- مودال إضافة طالب لجروب تاني (من غير دفع) ---------- */}
      {modal === "enroll" && (
        <Modal title="➕ إضافة طالب لجروب / كورس تاني"
          hint="بيتضاف للجروب بنفس حسابه وباسورده من غير حساب جديد. الدفع بيتسجل لوحده من قسم «الاشتراكات والدفع»."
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
            </div>
          {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button type="button" className={`${btnCls} flex-1`}
              disabled={!enrollForm.student_id || !enrollForm.group_id}
              onClick={() => void (async () => {
                const ok = await act(async () => {
                  const existing = enrollments.find((x) => x.student_id === enrollForm.student_id && x.group_id === enrollForm.group_id);
                  if (existing && isActiveEnrollment(existing)) {
                    throw new Error("الطالب ده مشترك في الجروب ده أصلًا، فمش هيتسجل تاني. الدفع بيتسجل من قسم الاشتراكات والدفع.");
                  }
                  if (existing) {
                    // كان خرج من الجروب قبل كده: نفس الاشتراك بيتنشط والسجل بيكمل، من غير أي دفع.
                    await reactivateEnrollment(existing.id, {
                      payment_status: existing.payment_status, amount_paid: existing.amount_paid,
                      amount_total: existing.amount_total, show_payment: existing.show_payment,
                    });
                    return;
                  }
                  await createEnrollment({
                    student_id: enrollForm.student_id, group_id: enrollForm.group_id,
                    payment_status: "partial", amount_paid: 0, amount_total: 0, show_payment: true,
                  });
                }, "اتضاف الطالب للجروب ✅ سجل الدفع من قسم الاشتراكات والدفع");
                if (ok) setModal(null);
              })()}>
              💾 ضيف الطالب للجروب
            </button>
            <button type="button" className={ghostCls} onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}

      {/* ---------- مودال دفع شهر ---------- */}
      {modal === "payment" && (
        <Modal title={payForm.id ? "💰 تعديل دفعة" : "💰 إضافة دفعة"}
          hint="كل دفعة مربوطة بجروب وكورس معين. اختار النوع: شهري لاشتراك الشهر، أو بالسيشن لدفع جلسات معينة، وكاملة أو جزئية."
          onClose={() => setModal(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <select className={inputCls} value={payForm.enrollment_id}
              onChange={(e) => {
                const enr = enrollments.find((x) => x.id === e.target.value);
                const existing = e.target.value && !payForm.id && payForm.payment_type === "monthly"
                  ? payments.find((x) => x.enrollment_id === e.target.value && x.month === payForm.month && x.payment_type !== "session")
                  : undefined;
                setPayForm({
                  ...payForm, enrollment_id: e.target.value,
                  id: existing?.id ?? payForm.id,
                  amount_due: String(existing?.amount_due ?? enr?.amount_total ?? 1400),
                  amount_paid: String(existing?.amount_paid ?? payForm.amount_paid ?? ""),
                  status: existing?.status ?? payForm.status,
                  note: existing?.note ?? payForm.note,
                });
              }}>
              <option value="">اختار الطالب والجروب</option>
              {enrollments.map((e) => (
                <option key={e.id} value={e.id}>
                  {(e.profiles?.name || studentName(e.student_id))} — {e.portal_groups?.name} · {e.portal_groups?.course}
                  {isActiveEnrollment(e) ? "" : " (خرج من الجروب)"}
                </option>
              ))}
            </select>
            <select className={inputCls} value={payForm.payment_type}
              onChange={(e) => setPayForm({ ...payForm, payment_type: e.target.value as "monthly" | "session" })}>
              <option value="monthly">🗓️ دفع شهري</option>
              <option value="session">🎟️ دفع بالسيشن</option>
            </select>
            {payForm.payment_type === "monthly" ? (
              <input className={inputCls} type="month" value={payForm.month}
                onChange={(e) => setPayForm({ ...payForm, month: e.target.value })} />
            ) : (
              <>
                <input className={inputCls} type="date" value={payForm.session_date}
                  onChange={(e) => setPayForm({
                    ...payForm, session_date: e.target.value,
                    month: e.target.value ? e.target.value.slice(0, 7) : payForm.month,
                  })} />
                <input className={inputCls} type="number" min="1" placeholder="عدد السيشنز"
                  value={payForm.sessions_count}
                  onChange={(e) => setPayForm({ ...payForm, sessions_count: e.target.value })} />
              </>
            )}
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
                    id: payForm.id || undefined,
                    enrollment_id: enr.id, student_id: enr.student_id, month: payForm.month,
                    amount_due: Number(payForm.amount_due) || 0,
                    amount_paid: Number(payForm.amount_paid) || 0,
                    status: payForm.status, note: payForm.note,
                    payment_type: payForm.payment_type,
                    session_date: payForm.payment_type === "session" ? (payForm.session_date || null) : null,
                    sessions_count: payForm.payment_type === "session" ? (Number(payForm.sessions_count) || 0) : 0,
                  });
                }, "اتحفظ دفع الشهر ✅");
                if (ok) setModal(null);
              })()}>
              💾 احفظ الدفعة
            </button>
            <button type="button" className={ghostCls} onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}
      {/* ---------- مودال إخراج طالب من جروب ---------- */}
      {modal === "exit" && exitTarget && (
        <Modal title="🚪 إخراج الطالب من الجروب"
          hint={`هتخرج ${exitTarget.profiles?.name || studentName(exitTarget.student_id)} من جروب ${exitTarget.portal_groups?.name} (${exitTarget.portal_groups?.course} · ${exitTarget.portal_groups?.level}). الاشتراك مش هيتمسح: هيتسجل في السجل إنه خرج في الشهر ده بالسبب، والحضور والدفع بيفضلوا محفوظين، والجروب مش هيظهر له في البورتال ولا في تنبيهات الدفع.`}
          onClose={() => setModal(null)}>
          <div className="grid gap-3">
            <label className="font-bold text-navy-800">شهر الخروج
              <input className={`${inputCls} mt-1`} type="month" value={exitForm.month}
                onChange={(e) => setExitForm({ ...exitForm, month: e.target.value })} />
            </label>
            <label className="font-bold text-navy-800">سبب الخروج
              <select className={`${inputCls} mt-1`} value={exitForm.reason}
                onChange={(e) => setExitForm({ ...exitForm, reason: e.target.value })}>
                <option value="خلصت المستوى ورفضت المستوى اللي بعده">خلصت المستوى ورفضت المستوى اللي بعده</option>
                <option value="خلصت المستوى">خلصت المستوى</option>
                <option value="رفضت المستوى اللي بعده">رفضت المستوى اللي بعده</option>
                <option value="أخرى">أخرى</option>
              </select>
            </label>
            {exitForm.reason === "أخرى" && (
              <input className={inputCls} placeholder="اكتب السبب" value={exitForm.other}
                onChange={(e) => setExitForm({ ...exitForm, other: e.target.value })} />
            )}
          </div>
          {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
          <div className="mt-5 flex gap-2">
            <button type="button" className="flex-1 rounded-full bg-red-600 px-6 py-2.5 font-extrabold text-white transition hover:bg-red-700 disabled:opacity-50"
              disabled={!exitForm.month}
              onClick={() => void (async () => {
                const reason = exitForm.reason === "أخرى"
                  ? (exitForm.other.trim() || "أخرى") : exitForm.reason;
                const ok = await act(
                  () => exitEnrollment(exitTarget.id, exitForm.month, reason),
                  `خرج الطالب من الجروب واتسجل في السجل بشهر ${exitForm.month} ✅`);
                if (ok) { setExitTarget(null); setModal(null); }
              })()}>
              🚪 تأكيد الإخراج من الجروب
            </button>
            <button type="button" className={ghostCls} onClick={() => setModal(null)}>إلغاء</button>
          </div>
        </Modal>
      )}

      {/* ---------- مودال سجل الطالب ---------- */}
      {modal === "history" && historyStudent && (() => {
        const mineAll = enrollments.filter((e) => e.student_id === historyStudent.id);
        const events = enrollmentEvents
          .filter((ev) => ev.student_id === historyStudent.id)
          .slice().sort((a, b) => a.created_at.localeCompare(b.created_at));
        const myPayments = payments.filter((x) => x.student_id === historyStudent.id)
          .slice().sort((a, b) => a.month.localeCompare(b.month));
        const myAttendance = attendance.filter((a) => a.student_id === historyStudent.id);
        const present = myAttendance.filter((a) => a.present).length;
        const eventLabel = (t: EnrollmentEvent["event_type"]) =>
          t === "joined" ? "➕ دخل الجروب" : t === "exited" ? "🚪 خرج من الجروب" : "↩️ رجع للجروب";
        return (
          <Modal title={`📜 سجل ${historyStudent.name}`}
            hint="كل الجروبات اللي دخلها وخرج منها، بالكورس والليفل والشهر، والدفع والحضور محفوظين حتى بعد الخروج."
            onClose={() => setModal(null)}>
            <p className="font-extrabold text-navy-900">👥 الجروبات</p>
            {mineAll.length === 0
              ? <p className="mt-1 font-medium text-navy-700/80">لسه ما اشتركش في أي جروب.</p>
              : (
                <ul className="mt-2 space-y-2">
                  {mineAll.map((e) => (
                    <li key={e.id} className="rounded-2xl bg-[#fbfdff] px-4 py-3 ring-1 ring-navy-100/70">
                      <span className="font-extrabold text-navy-900">
                        {e.portal_groups?.course} — {e.portal_groups?.name}
                      </span>
                      <span className="block text-sm font-medium text-navy-700/75">{e.portal_groups?.level}</span>
                      {isActiveEnrollment(e)
                        ? <span className={chip("bg-emerald-50 text-emerald-700 ring-emerald-200")}>مشترك حاليًا ✅</span>
                        : (
                          <span className={chip("bg-amber-50 text-amber-700 ring-amber-200")}>
                            خرج في <span dir="ltr">{e.ended_month || "—"}</span>
                            {e.end_reason ? ` · ${e.end_reason}` : ""}
                          </span>
                        )}
                    </li>
                  ))}
                </ul>
              )}
            <p className="mt-5 font-extrabold text-navy-900">🗂️ سجل الدخول والخروج</p>
            {events.length === 0
              ? <p className="mt-1 font-medium text-navy-700/80">
                  {eventsMissing
                    ? "السجل لسه مش جاهز — شغل supabase/portal-update-6.sql في SQL Editor."
                    : "لسه ما فيش أحداث مسجلة."}
                </p>
              : (
                <ul className="mt-2 divide-y divide-navy-100/70">
                  {events.map((ev) => (
                    <li key={ev.id} className="py-2.5 font-medium text-navy-800">
                      <b className="text-navy-900">{eventLabel(ev.event_type)}</b>
                      {" — "}{ev.course} · {ev.group_name}
                      <span className="block text-sm text-navy-700/75">
                        {ev.level} · شهر <span dir="ltr">{ev.event_month}</span>
                        {ev.reason ? ` · ${ev.reason}` : ""}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            <p className="mt-5 font-extrabold text-navy-900">💰 سجل الدفع</p>
            {myPayments.length === 0
              ? <p className="mt-1 font-medium text-navy-700/80">لسه ما فيش دفعات مسجلة.</p>
              : (
                <ul className="mt-2 divide-y divide-navy-100/70">
                  {myPayments.map((pay) => {
                    const enr = enrollments.find((e) => e.id === pay.enrollment_id);
                    return (
                      <li key={pay.id} className="flex flex-wrap items-center gap-1.5 py-2.5 font-medium text-navy-800">
                        {invoiceNoBadge(pay)}
                        <span dir="ltr" className="font-bold">{pay.month}</span>
                        <span className="ms-2">
                          {paymentTypeLabel(pay)} — {enr?.portal_groups?.name || "جروب"}
                          {enr?.portal_groups?.course ? ` · ${enr.portal_groups.course}` : ""}
                          {pay.payment_type === "session" && pay.sessions_count ? ` · ${pay.sessions_count} سيشن` : ""}
                        </span>
                        {payChip(pay.status, pay.amount_paid, pay.amount_due)}
                        <span className="ms-2">{invoiceBtns(pay)}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            <p className="mt-5 font-extrabold text-navy-900">
              ✅ الحضور: {present} حضور من {myAttendance.length} جلسة
            </p>
            <div className="mt-5 flex">
              <button type="button" className={`${btnCls} flex-1`} onClick={() => setModal(null)}>تمام</button>
            </div>
          </Modal>
        );
      })()}
    </div>
  );
}
