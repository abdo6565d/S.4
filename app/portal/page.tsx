"use client";
/**
 * بورتال Mindivora — رابط مخفي (/portal) مش مربوط في الهيدر.
 * عند الدخول يختار: طالب ولا مدرس (Radio Button).
 * الطالب يشوف كورساته والدفع والحضور ويراسل مدرس جروبه (قراءة بس).
 * المدرس يشوف جروباته وطلابه ويعلّم الحضور ويرد على الرسائل.
 * الحساب يقدر يبقى أدمن ومدرس معًا (تحديث 5): يختار «مدرس»
 * فيدخل بورتال المدرس، وصلاحيات الأدمن تفضل معاه في صفحة الأدمن.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { asset } from "@/lib/asset";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  portalSignIn, portalSignOut, hasPortalSession, fetchMyProfile,
  fetchMyEnrollments, fetchMyAttendance, fetchMyPayments, sendPortalMessage,
  fetchMyMessages, fetchProfilesByIds, markMyMessagesRead, isTeacherProfile,
  fetchMyReports, markMyReportsRead,
  currentMonth, formatTime, groupSchedule, isActiveEnrollment,
  type Profile, type Enrollment, type AttendanceRow, type Payment, type PortalMessage, type StudentReport,
} from "@/lib/supabase/portal";
import TeacherPortal from "@/components/portal/TeacherPortal";
import StudentReports from "@/components/portal/StudentReports";
import StudentProgress from "@/components/portal/StudentProgress";
import { NotificationBell, MessageToast } from "@/components/portal/PortalNotifications";

const inputCls = "w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-3.5 font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100";
const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";

export default function PortalPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRow[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [accountType, setAccountType] = useState<"student" | "teacher">("student");
  /** العرض الحالي بعد الدخول — الحساب المزدوج يقدر يبدل بينهم. */
  const [view, setView] = useState<"student" | "teacher" | "admin">("student");
  /** قسم داشبورد الطالب الحالي — كل قسم في عرض لوحده زي الأدمن. */
  const [section, setSection] = useState<"overview" | "courses" | "attendance" | "reports" | "progress" | "messages">("overview");
  const [messages, setMessages] = useState<PortalMessage[]>([]);
  const [reports, setReports] = useState<StudentReport[]>([]);
  const knownReportIds = useRef<Set<string> | null>(null);
  const [teachersById, setTeachersById] = useState<Record<string, Profile>>({});
  const [recipientGroup, setRecipientGroup] = useState("");
  const [lastSeenAt, setLastSeenAt] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const knownMessageIds = useRef<Set<string> | null>(null);
  const messagesSectionRef = useRef<HTMLDivElement | null>(null);
  const messagesVisible = useRef(false);

  const markMessagesSeen = useCallback((msgs: PortalMessage[], profileId: string) => {
    const latest = msgs.filter((m) => m.sender_role === "teacher")
      .reduce((max, m) => (m.created_at > max ? m.created_at : max), "");
    const seenAt = latest || new Date().toISOString();
    try { localStorage.setItem(`mindivora-portal-last-seen-${profileId}`, seenAt); } catch { /* خاص */ }
    setLastSeenAt(seenAt);
    // تحديث 4: التعليم في الداتابيز عشان العدّاد يبقى على الحساب من أي جهاز.
    // لو العمود لسه ما اتضافش (الـSQL ما اتشغلش) الـRPC هتفشل بهدوء
    // والعدّاد يفضل شغال من localStorage زي ما هو.
    if (msgs.some((m) => m.sender_role === "teacher" && m.student_read === false)) {
      setMessages((prev) => prev.map((m) =>
        m.sender_role === "teacher" ? { ...m, student_read: true } : m));
      void markMyMessagesRead().catch(() => undefined);
    }
  }, []);

  const load = useCallback(async (expected?: "student" | "teacher") => {
    setState("loading"); setError("");
    try {
      const p = await fetchMyProfile();
      if (!p) {
        setState("error");
        setError("حسابك لسه مش مربوط ببيانات عندنا. كلم الإدارة تتأكد إن إيميلك مسجل عندها بنفس الإيميل ده.");
        return;
      }
      const canTeach = isTeacherProfile(p);
      const canStudent = p.role === "student";
      if (expected === "teacher" && !canTeach) {
        await portalSignOut();
        setProfile(null);
        setState("error");
        setError(p.role === "admin"
          ? "الحساب ده أدمن بس ولسه مش متعين كمدرس. عيّنه كمدرس من قسم المدرسين في الأدمن (وشغل supabase/portal-update-5.sql لو لسه ما اتشغلش)، أو ادخل صفحة الأدمن على طول."
          : "الحساب ده حساب طالب، اختار «طالب» فوق وسجل دخولك تاني.");
        return;
      }
      if (expected === "student" && !canStudent && p.role !== "admin") {
        await portalSignOut();
        setProfile(null);
        setState("error");
        setError("الحساب ده حساب مدرس، اختار «مدرس» فوق وسجل دخولك تاني.");
        return;
      }
      setProfile(p);
      const nextView = expected === "teacher" && canTeach ? "teacher"
        : canStudent ? "student"
        : p.role === "admin" ? "admin" : "teacher";
      setView(nextView);
      if (nextView === "student") {
        const [enr, att, pay, msgs, reps] = await Promise.all([
          fetchMyEnrollments(), fetchMyAttendance(),
          fetchMyPayments().catch(() => [] as Payment[]),
          fetchMyMessages().catch(() => [] as PortalMessage[]),
          fetchMyReports().catch(() => [] as StudentReport[]),
        ]);
        setEnrollments(enr); setAttendance(att); setPayments(pay); setMessages(msgs);
        setReports(reps); knownReportIds.current = new Set(reps.map((r) => r.id));
        knownMessageIds.current = new Set(msgs.map((m) => m.id));
        try { setLastSeenAt(localStorage.getItem(`mindivora-portal-last-seen-${p.id}`)); } catch { setLastSeenAt(null); }
        const teacherIds = [...enr.map((e) => e.portal_groups?.teacher_id ?? ""), ...reps.map((r) => r.teacher_id)].filter(Boolean);
        const teacherProfiles = await fetchProfilesByIds(teacherIds).catch(() => [] as Profile[]);
        setTeachersById(Object.fromEntries(teacherProfiles.map((t) => [t.id, t])));
        const firstWithTeacher = enr.find((e) => e.portal_groups?.teacher_id);
        if (firstWithTeacher) setRecipientGroup(firstWithTeacher.group_id);
      }
      setState("idle");
    } catch {
      setState("error");
      setError("مش قادر أجيب بياناتك. جرب تاني، ولو المشكلة فضلت كلم الإدارة.");
    }
  }, []);

  useEffect(() => {
    if (isSupabaseConfigured()) {
      void hasPortalSession().then((ok) => { if (ok) void load(); });
    }
  }, [load]);

  // تحديث تلقائي للرسائل كل 5 ثواني والبورتال مفتوح (بيقف والتاب مخفي).
  useEffect(() => {
    if (!profile || view !== "student") return;
    const tick = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const msgs = await fetchMyMessages();
        const known = knownMessageIds.current;
        const fresh = known
          ? msgs.filter((m) => m.sender_role === "teacher" && !known.has(m.id))
          : [];
        knownMessageIds.current = new Set(msgs.map((m) => m.id));
        setMessages(msgs);
        if (fresh.length) {
          if (messagesVisible.current) markMessagesSeen(msgs, profile.id);
          else setToast(fresh.length === 1 ? "وصلتك رسالة جديدة من مدرسك" : `وصلك ${fresh.length} رسائل جديدة من مدرسك`);
        }
        const reps = await fetchMyReports().catch(() => null);
        if (reps) {
          const knownR = knownReportIds.current;
          const freshR = knownR ? reps.filter((r) => !knownR.has(r.id)) : [];
          knownReportIds.current = new Set(reps.map((r) => r.id));
          setReports(reps);
          if (freshR.length) {
            setToast(`📋 وصلك تقرير تقدم جديد في ${freshR[0].course} من مدرسك!`);
          }
        }
      } catch { /* هنحاول تاني في اللفة الجاية */ }
    };
    const timer = setInterval(() => void tick(), 5000);
    return () => clearInterval(timer);
  }, [profile, view, markMessagesSeen]);

  // لو قسم الرسائل باين على الشاشة، الرسائل اللي فيه تعتبر مقروءة.
  useEffect(() => {
    if (!profile || profile.role !== "student" || !messagesSectionRef.current) return;
    const el = messagesSectionRef.current;
    const observer = new IntersectionObserver((entries) => {
      messagesVisible.current = entries.some((e) => e.isIntersecting);
      if (messagesVisible.current) markMessagesSeen(messages, profile.id);
    }, { threshold: 0.15 });
    observer.observe(el);
    return () => observer.disconnect();
  }, [profile, view, section, messages, markMessagesSeen]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 10000);
    return () => clearTimeout(t);
  }, [toast]);

  async function login() {
    setState("loading"); setError("");
    try { await portalSignIn(email, password); await load(accountType); }
    catch (e) {
      setState("error");
      const msg = e instanceof Error ? e.message.toLowerCase() : "";
      setError(msg.includes("not confirmed")
        ? "حسابك لسه مش متفعل. كلم الإدارة تفعلهولك."
        : "الإيميل أو الباسورد غلط. راجع البيانات اللي الإدارة بعتتهالك، واتأكد إن ما فيش مسافات زيادة.");
    }
  }

  async function send() {
    if (!profile || !message.trim()) return;
    const target = enrollments.filter(isActiveEnrollment).find((e) => e.group_id === recipientGroup);
    const teacherId = target?.portal_groups?.teacher_id ?? null;
    try {
      await sendPortalMessage(profile.id, message.trim(), teacherId, target?.group_id ?? null);
      setMessage(""); setSent(true);
      const msgs = await fetchMyMessages().catch(() => messages);
      knownMessageIds.current = new Set(msgs.map((m) => m.id));
      setMessages(msgs);
    } catch { setError("الرسالة ما اتبعتتش، جرب تاني."); }
  }

  if (!profile) {
    return (
      <main dir="rtl" className="mx-auto max-w-md px-4 py-16">
        <div className={cardCls}>
          <div className="flex justify-center">
            <Image src={asset("/logo/mindivora-logo.png")} alt="Mindivora" width={170} height={102} className="h-16 w-auto" priority />
          </div>
          <h1 className="mt-4 text-center text-2xl font-extrabold text-navy-900">🎓 بورتال Mindivora</h1>
          <p className="mt-2 text-center font-medium text-navy-700/85">
            أنت طالب ولا مدرس؟ اختار وسجل دخولك بالإيميل والباسورد اللي الإدارة بعتتهملك.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2" role="radiogroup" aria-label="نوع الحساب">
            {([
              { value: "student", label: "🎓 طالب" },
              { value: "teacher", label: "👨‍🏫 مدرس" },
            ] as const).map((opt) => (
              <label key={opt.value}
                className={`flex cursor-pointer items-center justify-center gap-2 rounded-full py-3 font-extrabold ring-1 transition ${
                  accountType === opt.value
                    ? "bg-brand-500 text-white shadow-glow ring-brand-500"
                    : "bg-white text-navy-800 ring-navy-100 hover:ring-brand-400"
                }`}>
                <input type="radio" name="account-type" value={opt.value}
                  checked={accountType === opt.value}
                  onChange={() => setAccountType(opt.value)}
                  className="h-4 w-4 accent-current" />
                {opt.label}
              </label>
            ))}
          </div>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="الإيميل" dir="ltr" className={`${inputCls} mt-5 text-left`} />
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") void login(); }}
            placeholder="الباسورد" dir="ltr" className={`${inputCls} mt-3 text-left`} />
          {state === "error" && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
          <button disabled={state === "loading" || !email || !password} onClick={() => void login()}
            className="mt-5 w-full rounded-full bg-brand-500 py-4 text-lg font-extrabold text-white shadow-glow transition hover:bg-brand-600 disabled:opacity-50">
            {state === "loading" ? "جاري تسجيل الدخول…" : "تسجيل الدخول"}
          </button>
        </div>
      </main>
    );
  }

  const presentCount = attendance.filter((a) => a.present).length;
  const activeEnrollments = enrollments.filter(isActiveEnrollment);
  const endedEnrollments = enrollments.filter((e) => !isActiveEnrollment(e));
  // العدّاد من الداتابيز (student_read) أول ما تحديث 4 يتشغل، وقبلها
  // من آخر مرة شاف فيها الرسائل على الجهاز ده (localStorage).
  const dbUnreadKnown = messages.some((m) => m.sender_role === "teacher" && "student_read" in m);
  const unreadCount = view === "student"
    ? dbUnreadKnown
      ? messages.filter((m) => m.sender_role === "teacher" && m.student_read === false).length
      : messages.filter((m) => m.sender_role === "teacher" &&
          (!lastSeenAt || new Date(m.created_at).getTime() > new Date(lastSeenAt).getTime())).length
    : 0;
  const unreadReports = reports.filter((r) => !r.student_read).length;
  const openSection = (next: typeof section) => {
    setSection(next); setToast("");
    if (next === "messages") markMessagesSeen(messages, profile.id);
    if (next === "reports" && unreadReports > 0) {
      setReports(reports.map((r) => ({ ...r, student_read: true })));
      void markMyReportsRead().catch(() => undefined);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const openMessages = () => openSection("messages");
  const openToast = () => openSection(toast.includes("تقرير") ? "reports" : "messages");

  return (
    <main dir="rtl" className={`mx-auto px-4 py-10 sm:px-6 ${view === "admin" ? "max-w-4xl" : "max-w-6xl"}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-navy-900">
          أهلًا {profile.name || "بيك"} 👋
        </h1>
        {view === "student" && (
          <span className="flex items-center gap-2">
            <button type="button"
              className="relative rounded-full bg-brand-500 px-5 py-2.5 font-extrabold text-white transition hover:bg-brand-600"
              onClick={() => openSection("reports")}>
              📋 تقاريري
              {unreadReports > 0 && (
                <span className="absolute -top-2 -start-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-extrabold text-white ring-2 ring-white">
                  {reports.filter((r) => !r.student_read).length}
                </span>
              )}
            </button>
            <NotificationBell unread={unreadCount} onClick={openMessages} />
          </span>
        )}
        {isTeacherProfile(profile) && profile.role === "student" && (
          <button onClick={() => setView(view === "teacher" ? "student" : "teacher")}
            className="rounded-full bg-white px-5 py-2.5 font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400">
            {view === "teacher" ? "🎓 بورتال الطالب" : "👨‍🏫 بورتال المدرس"}
          </button>
        )}
        {isTeacherProfile(profile) && profile.role === "admin" && view !== "teacher" && (
          <button onClick={() => setView("teacher")}
            className="rounded-full bg-white px-5 py-2.5 font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400">
            👨‍🏫 بورتال المدرس
          </button>
        )}
        <button onClick={() => { void portalSignOut(); setProfile(null); }}
          className="rounded-full bg-white px-5 py-2.5 font-bold text-red-600 ring-1 ring-navy-100 transition hover:ring-red-300">
          تسجيل خروج
        </button>
      </div>

      {view === "teacher" ? (
        <div className="mt-6"><TeacherPortal profile={profile} /></div>
      ) : view === "admin" ? (
        <div className={`${cardCls} mt-6`}>
          <p className="font-bold text-navy-800">
            أنت مسجل كأدمن{isTeacherProfile(profile) ? " ومدرس في نفس الحساب" : ""}.
            إدارة الطلاب والجروبات والمدرسين من صفحة الأدمن
            {isTeacherProfile(profile) ? "، وجروباتك وحضور طلابك ورسائلهم من بورتال المدرس" : ""}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a href="/admin/bookings/" className="inline-block rounded-full bg-brand-500 px-6 py-3 font-extrabold text-white">
              افتح صفحة الأدمن
            </a>
            {isTeacherProfile(profile) && (
              <button onClick={() => setView("teacher")}
                className="rounded-full bg-white px-6 py-3 font-extrabold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400">
                👨‍🏫 افتح بورتال المدرس
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 flex flex-col gap-5 md:flex-row md:items-start">
          <aside className="shrink-0 md:sticky md:top-6 md:w-64">
            <nav aria-label="أقسام بورتال الطالب"
              className="flex gap-2 overflow-x-auto rounded-[1.6rem] bg-navy-900 p-3 shadow md:flex-col md:overflow-visible">
              {([
                { key: "overview", label: "📊 نظرة عامة", badge: 0 },
                { key: "courses", label: "📚 كورساتي", badge: 0 },
                ...(profile.show_attendance ? [{ key: "attendance" as const, label: "✅ الحضور والغياب", badge: 0 }] : []),
                { key: "reports", label: "📋 تقاريري", badge: unreadReports },
                { key: "progress", label: "📈 تطوري", badge: 0 },
                { key: "messages", label: "✉️ رسائل إلى المدرس", badge: unreadCount },
              ] as const).map((item) => (
                <button key={item.key} type="button" onClick={() => openSection(item.key)}
                  className={`relative flex shrink-0 items-center justify-between gap-3 whitespace-nowrap rounded-2xl px-4 py-3 text-start font-extrabold transition md:w-full ${
                    section === item.key ? "bg-brand-500 text-white shadow-glow" : "text-white/85 hover:bg-white/10 hover:text-white"}`}>
                  <span>{item.label}</span>
                  {item.badge > 0 && (
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-red-500 px-1 text-xs font-extrabold text-white ring-2 ring-navy-900">
                      {item.badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>
          </aside>
          <div className="min-w-0 flex-1">
          {section === "overview" && (
            <>
              <h2 className="text-2xl font-extrabold text-navy-900">📊 نظرة عامة</h2>
              <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-4">
                {[
                  { label: "كورسات شغالة", value: activeEnrollments.length, go: "courses" as const },
                  { label: "حضور من جلساتك", value: attendance.length ? `${presentCount}/${attendance.length}` : "—", go: (profile.show_attendance ? "attendance" : "courses") as typeof section },
                  { label: "تقارير تقدم", value: reports.length, go: "reports" as const },
                  { label: "رسائل جديدة", value: unreadCount, go: "messages" as const },
                ].map((stat) => (
                  <button key={stat.label} type="button" onClick={() => openSection(stat.go)}
                    className={`${cardCls} text-start transition hover:ring-brand-400`}>
                    <p className="text-3xl font-extrabold text-navy-900">{stat.value}</p>
                    <p className="mt-1 font-bold text-navy-700/80">{stat.label}</p>
                  </button>
                ))}
              </div>
              <div className={`${cardCls} mt-4`}>
                <p className="text-lg font-extrabold text-navy-900">📚 كورساتك الشغالة</p>
                {activeEnrollments.length === 0
                  ? <p className="mt-2 font-medium text-navy-700/85">لسه ما فيش كورسات شغالة على حسابك. كلم الإدارة لو ده غلط.</p>
                  : <ul className="mt-3 space-y-2">
                      {activeEnrollments.map((e) => (
                        <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#fbfdff] px-4 py-3 ring-1 ring-navy-100/70">
                          <span className="font-extrabold text-navy-900">{e.portal_groups?.course} · {e.portal_groups?.level}</span>
                          <span className="font-bold text-navy-700/80">جروب {e.portal_groups?.name}</span>
                        </li>
                      ))}
                    </ul>}
                <button type="button" onClick={() => openSection("courses")}
                  className="mt-4 rounded-full bg-brand-500 px-6 py-3 font-extrabold text-white transition hover:bg-brand-600">
                  شوف تفاصيل كورساتك
                </button>
              </div>
            </>
          )}
          {section === "courses" && (<>
          <h2 className="text-2xl font-extrabold text-navy-900">📚 كورساتي</h2>
          {activeEnrollments.length === 0 && (
            <p className="mt-3 font-medium text-navy-700/85">لسه ما فيش كورسات شغالة على حسابك. كلم الإدارة لو ده غلط.</p>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {activeEnrollments.map((e) => {
              const g = e.portal_groups;
              const schedule = groupSchedule(g);
              const monthPays = payments.filter(
                (p) => p.enrollment_id === e.id && p.month === currentMonth());
              const monthDue = monthPays.reduce((sum, p) => sum + Number(p.amount_due || 0), 0);
              const monthPaid = monthPays.reduce((sum, p) => sum + Number(p.amount_paid || 0), 0);
              const monthStatus = monthPays.length === 0 ? null
                : monthPaid <= 0 ? "unpaid"
                : monthDue > 0 && monthPaid >= monthDue ? "full" : "partial";
              const remaining = monthPays.length
                ? Math.max(0, monthDue - monthPaid)
                : Math.max(0, Number(e.amount_total) - Number(e.amount_paid));
              const monthLabel = new Date().toLocaleDateString("ar-EG", { month: "long" });
              return (
                <div key={e.id} className={cardCls}>
                  <p className="text-xl font-extrabold text-navy-900">{g?.course || "كورس"}</p>
                  <p className="mt-1 font-bold text-brand-600">{g?.level}</p>
                  <dl className="mt-4 space-y-2 font-medium text-navy-800">
                    <div className="flex justify-between"><dt className="text-navy-700/70">الجروب</dt><dd className="font-bold">{g?.name}</dd></div>
                    {schedule.map((slot, i) => (
                      <div key={i} className="flex justify-between">
                        <dt className="text-navy-700/70">{slot.day}</dt>
                        <dd className="font-bold">{formatTime(slot.time)}</dd>
                      </div>
                    ))}
                    {g?.session_link && (
                      <div className="flex justify-between">
                        <dt className="text-navy-700/70">لينك السيشن</dt>
                        <dd><a href={g.session_link} target="_blank" rel="noreferrer"
                          className="font-extrabold text-brand-600 underline">ادخل السيشن 🎥</a></dd>
                      </div>
                    )}
                    {profile.show_payment && e.show_payment && (
                      <div className="flex justify-between">
                        <dt className="text-navy-700/70">دفع شهر {monthLabel}</dt>
                        <dd className={`font-extrabold ${monthStatus === "full" ? "text-emerald-600" : "text-amber-600"}`}>
                          {!monthStatus
                            ? "لسه ما اتسجلش دفع الشهر ده"
                            : monthStatus === "full"
                              ? "مدفوع بالكامل ✅"
                              : monthStatus === "partial"
                                ? `جزئي — المتبقي ${remaining.toLocaleString("ar-EG")} ج.م`
                                : "لسه ما اتدفعش"}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>
              );
            })}
          </div>

          {endedEnrollments.length > 0 && (
            <>
              <h2 className="mt-10 text-2xl font-extrabold text-navy-900">🏁 كورسات خلصتها</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                {endedEnrollments.map((e) => (
                  <div key={e.id} className={`${cardCls} opacity-90`}>
                    <p className="text-xl font-extrabold text-navy-900">{e.portal_groups?.course || "كورس"}</p>
                    <p className="mt-1 font-bold text-brand-600">{e.portal_groups?.level}</p>
                    <p className="mt-3 font-medium text-navy-800">
                      جروب {e.portal_groups?.name}
                      {e.ended_month ? <> · خلص في شهر <span dir="ltr" className="font-bold">{e.ended_month}</span></> : null}
                    </p>
                    <span className="mt-3 inline-block rounded-full bg-emerald-50 px-3 py-1 text-sm font-extrabold text-emerald-700 ring-1 ring-emerald-200">
                      مكتمل ✅
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}

          </>)}
          {section === "attendance" && profile.show_attendance && (
            <>
              <h2 className="text-2xl font-extrabold text-navy-900">
                ✅ الحضور والغياب <span className="text-lg font-bold text-navy-700/70">({presentCount} حضور من {attendance.length})</span>
              </h2>
              {attendance.length === 0
                ? <div className={`${cardCls} mt-4`}><p className="font-medium text-navy-700/85">لسه ما فيش جلسات مسجلة.</p></div>
                : enrollments.map((e) => {
                    const rows = attendance.filter((a) => a.enrollment_id === e.id);
                    if (!rows.length) return null;
                    const present = rows.filter((a) => a.present).length;
                    return (
                      <div key={e.id} className={`${cardCls} mt-4`}>
                        <p className="font-extrabold text-navy-900">
                          {e.portal_groups?.course} — {e.portal_groups?.name}
                          <span className="ms-2 font-bold text-navy-700/70">({present} حضور من {rows.length})</span>
                        </p>
                        <ul className="mt-2 divide-y divide-navy-100/70">
                          {rows.map((a) => (
                            <li key={a.id} className="flex items-center justify-between py-3 font-medium">
                              <span dir="ltr" className="font-bold text-navy-800">{a.session_date}</span>
                              <span className={`rounded-full px-3 py-1 text-sm font-extrabold ring-1 ${a.present ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "bg-red-50 text-red-600 ring-red-200"}`}>
                                {a.present ? "حاضر ✅" : "غايب ❌"}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
            </>
          )}

          {section === "reports" && (<>
          <h2 id="portal-reports" className="scroll-mt-6 text-2xl font-extrabold text-navy-900">
            📋 تقاريري
            {unreadReports > 0 && (
              <span className="ms-2 rounded-full bg-red-500 px-3 py-1 text-sm font-extrabold text-white">
                {reports.filter((r) => !r.student_read).length} جديد ✨
              </span>
            )}
          </h2>
          <p className="mt-1 font-medium text-navy-700/85">
            تقرير تقدمك الشهري من كل مدرس في كل كورس أنت فيه، مرسوم كرحلة مستويات.
          </p>
          <div className="mt-4">
            <StudentReports reports={reports} studentName={profile.name}
              teacherNames={Object.fromEntries(Object.values(teachersById).map((t) => [t.id, t.name]))} />
          </div>

          </>)}
          {section === "progress" && (<>
          <h2 className="text-2xl font-extrabold text-navy-900">📈 تطوري</h2>
          <p className="mt-1 font-medium text-navy-700/85">
            مقارنة تطورك في كل كورس شهر بشهر، محفوظة على طول: منحنى مهاراتك ورحلة
            مستوياتك من أول تقرير لآخر تقرير، حتى لو تقرير الشهر اللي فات اختفى من «تقاريري».
          </p>
          <div className="mt-4">
            <StudentProgress reports={reports}
              studentNameOf={() => profile.name}
              teacherNameOf={(id) => teachersById[id]?.name || "مدرس الكورس"}
              emptyText="لسه ما فيش تقارير منشورة ليك، فمقارنة تطورك شهر بشهر هتظهر هنا أول ما مدرسك ينشر أول تقرير 📈" />
          </div>
          </>)}
          {section === "messages" && (<>
          <h2 id="portal-messages" className="scroll-mt-6 text-2xl font-extrabold text-navy-900">
            ✉️ رسائل إلى المدرس
            {unreadCount > 0 && <span className="ms-2 rounded-full bg-red-500 px-3 py-1 text-sm font-extrabold text-white">{unreadCount} جديدة</span>}
          </h2>
          <div ref={messagesSectionRef} className={`${cardCls} mt-4`}>
            {activeEnrollments.filter((e) => e.portal_groups?.teacher_id).length === 0 ? (
              <p className="font-medium text-navy-700/85">
                لسه ما فيش مدرس متعين على جروبك، فالرسائل مش شغالة دلوقتي. كلم الإدارة لو محتاج حاجة ضرورية.
              </p>
            ) : (
              <>
                <label className="font-extrabold text-navy-900">ابعت لمدرس:</label>
                <select value={recipientGroup} onChange={(e) => { setRecipientGroup(e.target.value); setSent(false); }}
                  className={`${inputCls} mt-2`}>
                  {activeEnrollments.filter((e) => e.portal_groups?.teacher_id).map((e) => (
                    <option key={e.id} value={e.group_id}>
                      {teachersById[e.portal_groups!.teacher_id!]?.name || "مدرس الجروب"}
                      {" — "}{e.portal_groups?.course} · {e.portal_groups?.name}
                    </option>
                  ))}
                </select>
                {(() => {
                  const target = activeEnrollments.find((e) => e.group_id === recipientGroup);
                  const teacherId = target?.portal_groups?.teacher_id;
                  const groupLabel = target?.portal_groups
                    ? `${target.portal_groups.course} · ${target.portal_groups.level} · جروب ${target.portal_groups.name}`
                    : "الجروب المختار";
                  const teacherName = teacherId ? teachersById[teacherId]?.name || "مدرس الجروب" : "مدرس الجروب";
                  // خيط كل جروب لوحده: رسائل الجروب المختار بس (والقديمة من غير جروب تظهر معلمة).
                  const thread = messages.filter((m) =>
                    m.group_id ? m.group_id === recipientGroup : m.teacher_id === teacherId);
                  return (
                    <>
                    <p className="mt-3 rounded-xl bg-brand-50 px-4 py-3 font-bold text-navy-900 ring-1 ring-brand-100">
                      👨‍🏫 أنت بتبعت لـ{teacherName}، مدرسك في {groupLabel}. الرسائل اللي تحت دي خاصة بالجروب ده بس.
                    </p>
                    {thread.length > 0 ? (
                    <ul className="mt-4 space-y-2">
                      {thread.map((m) => (
                        <li key={m.id}
                          className={`max-w-[85%] rounded-2xl px-4 py-2.5 font-medium ${
                            m.sender_role === "teacher"
                              ? "bg-brand-50 text-navy-900 ring-1 ring-brand-100"
                              : "ms-auto bg-brand-500 text-white"
                          }`}>
                          <span className="block text-xs font-bold opacity-75">
                            {m.sender_role === "teacher"
                              ? (teacherId ? teachersById[teacherId]?.name || "المدرس" : "المدرس")
                              : "أنت"}
                            {" · "}{new Date(m.created_at).toLocaleString("ar-EG")}
                            {" · "}{m.group_id ? groupLabel : "رسالة قديمة من غير جروب محدد"}
                          </span>
                          {m.body}
                        </li>
                      ))}
                    </ul>
                    ) : (
                      <p className="mt-4 font-medium text-navy-700/85">لسه ما فيش رسائل في {groupLabel}.</p>
                    )}
                    </>
                  );
                })()}
                <textarea value={message} onChange={(e) => { setMessage(e.target.value); setSent(false); }}
                  rows={4} placeholder="عندك سؤال أو مشكلة؟ اكتبها لمدرسك هنا…"
                  className={`${inputCls} mt-4 resize-none`} />
                {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
                {sent && <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-700">وصلت رسالتك لمدرسك ✅</p>}
                <button disabled={!message.trim()} onClick={() => void send()}
                  className="mt-4 rounded-full bg-brand-500 px-8 py-3.5 text-lg font-extrabold text-white shadow-glow transition hover:bg-brand-600 disabled:opacity-50">
                  ابعت
                </button>
              </>
            )}
          </div>
          </>)}
          </div>
        </div>
      )}
      <MessageToast text={toast} onClick={openToast} onDismiss={() => setToast("")} />
    </main>
  );
}
