"use client";
/**
 * داشبورد الأدمن — Sidebar بفئات: وارد (الحجوزات)، الموقع (مشاريع
 * طلابنا)، التشغيل (نظرة عامة، الطلاب والجروبات، الاشتراكات والدفع، المدرسين، نشاط الطلاب).
 * الحضور ورسائل الطلاب عند المدرس في بورتاله، مش هنا.
 *
 * وضعين للدخول:
 * 1) Supabase متظبط: تسجيل دخول بالإيميل والباسورد (حساب الأدمن اللي
 *    اتعمل في Supabase)، والحجوزات بتتقرأ من قاعدة البيانات. الحجوزات
 *    القديمة اللي في Google Sheet بس تقدر تدمجها بمفتاح الشيت من زرار
 *    «دمج حجوزات الشيت» جوه الصفحة.
 * 2) Supabase مش متظبط (الاحتياطي الحالي): مفتاح أدمن الشيت (ADMIN_TOKEN)
 *    زي ما هو بالظبط، والحجوزات من Google Sheet.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchBookings, fetchBookingsFromSupabase, updateBookingStatus, isSheetConfigured, type BookingRecord,
} from "@/lib/booking/submit";
import { isSupabaseConfigured, adminSignIn, adminSignOut, hasAdminSession } from "@/lib/supabase/client";
import StudentProjectsManager from "@/components/admin/StudentProjectsManager";
import PortalManager from "@/components/admin/PortalManager";
import AnalyticsOverview from "@/components/admin/AnalyticsOverview";
import SteamivoraStatsOverview from "@/components/admin/SteamivoraStatsOverview";

const TOKEN_KEY = "mindforge-admin-token";
const STATUSES = ["جديد", "حجز لم يكتمل", "تم التواصل", "مؤكد", "ملغي"];
const INCOMPLETE_MARKER = "محاولة حجز لم تكتمل";
const isIncomplete = (b: BookingRecord) =>
  b.status === "حجز لم يكتمل" || b.notes.includes(INCOMPLETE_MARKER) || b.level.includes(INCOMPLETE_MARKER);
const displayStatus = (b: BookingRecord) => (isIncomplete(b) && b.status === "جديد" ? "حجز لم يكتمل" : b.status);
const STATUS_CLS: Record<string, string> = {
  "جديد": "bg-brand-50 text-brand-600 ring-brand-100",
  "حجز لم يكتمل": "bg-amber-100 text-amber-900 ring-amber-300",
  "تم التواصل": "bg-amber-50 text-amber-700 ring-amber-200",
  "مؤكد": "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "ملغي": "bg-red-50 text-red-600 ring-red-200",
};

export default function AdminBookingsPage() {
  const supabaseMode = isSupabaseConfigured();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [sheetToken, setSheetToken] = useState("");
  const [showSheetMerge, setShowSheetMerge] = useState(false);
  const [token, setToken] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("الكل");
  const [courseFilter, setCourseFilter] = useState("الكل");
  const [tab, setTab] = useState<"overview" | "bookings" | "projects" | "operations" | "teachers" | "activity" | "payments" | "expenses" | "analytics">("overview");

  const load = useCallback(async (tok: string) => {
    setState("loading"); setError("");
    try {
      const list = await fetchBookings(tok);
      setBookings([...list].sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt)));
      setUnlocked(true);
      setState("idle");
    } catch (e) {
      setState("error");
      setError(e instanceof Error && e.message === "unauthorized"
        ? "المفتاح غلط. راجع ADMIN_TOKEN اللي حطيته في كود Apps Script."
        : "مش قادر أوصل للشيت. راجع رابط GOOGLE_SHEET_ENDPOINT وإن الـ Web App منشور بـ Access: Anyone.");
    }
  }, []);

  const loadFromSupabase = useCallback(async () => {
    setState("loading"); setError("");
    try {
      const list = await fetchBookingsFromSupabase();
      setBookings([...list].sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt)));
      setUnlocked(true);
      setState("idle");
    } catch {
      setState("error");
      setError("مش قادر أجيب الحجوزات من Supabase. راجع إنك مسجل دخولك وإن جدول bookings اتعمل من ملف schema.sql.");
    }
  }, []);

  async function loginWithEmail() {
    setState("loading"); setError("");
    try {
      await adminSignIn(email, password);
      await loadFromSupabase();
    } catch {
      setState("error");
      setError("الإيميل أو الباسورد غلط. راجع حساب الأدمن اللي عملته في Supabase > Authentication > Users.");
    }
  }

  /** دمج الحجوزات القديمة من Google Sheet فوق حجوزات Supabase (من غير تكرار). */
  async function mergeSheetBookings() {
    setState("loading"); setError("");
    try {
      const sheetList = await fetchBookings(sheetToken);
      localStorage.setItem(TOKEN_KEY, sheetToken);
      setToken(sheetToken);
      setBookings((current) => {
        const seen = new Set(current.map((b) => b.id));
        const merged = [...current, ...sheetList.filter((b) => !seen.has(b.id))];
        return merged.sort((a, b) => +new Date(b.submittedAt) - +new Date(a.submittedAt));
      });
      setShowSheetMerge(false);
      setState("idle");
    } catch {
      setState("error");
      setError("مفتاح الشيت غلط أو مش قادر أوصل للشيت. راجع ADMIN_TOKEN.");
    }
  }

  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY) || "";
    if (saved) { setToken(saved); setSheetToken(saved); }
    if (supabaseMode) {
      // لو الجلسة لسه محفوظة في المتصفح نفتح على طول من غير ما يكتب الباسورد تاني.
      void hasAdminSession().then((ok) => { if (ok) void loadFromSupabase(); });
    } else if (saved) {
      void load(saved);
    } else if (!isSheetConfigured()) {
      void load("");
    }
  }, [load, loadFromSupabase, supabaseMode]);

  const courses = useMemo(() => ["الكل", ...Array.from(new Set(bookings.map((b) => b.course)))], [bookings]);
  const visible = bookings.filter((b) =>
    (statusFilter === "الكل" || displayStatus(b) === statusFilter) &&
    (courseFilter === "الكل" || b.course === courseFilter) &&
    (`${b.studentName} ${b.parentName} ${b.phone}`.includes(query.trim())));
  const newCount = bookings.filter((b) => b.status === "جديد" && !isIncomplete(b)).length;
  const incompleteCount = bookings.filter((b) => isIncomplete(b) && b.status !== "تم التواصل" && b.status !== "ملغي").length;

  async function changeStatus(id: string, status: string) {
    setBookings((list) => list.map((b) => (b.id === id ? { ...b, status } : b)));
    try { await updateBookingStatus(id, status, supabaseMode ? sheetToken : token); } catch { /* هتتظبط مع أول تحديث */ }
  }

  if (!unlocked) {
    return (
      <main dir="rtl" className="mx-auto max-w-md px-4 py-20">
        <div className="rounded-[1.8rem] bg-white p-8 shadow ring-1 ring-navy-100/70">
          <h1 className="text-2xl font-extrabold text-navy-900">🔐 أدمن Mindivora</h1>
          {supabaseMode ? (
            <>
              <p className="mt-2 font-medium text-navy-700/85">
                سجل دخولك بإيميل وباسورد حساب الأدمن اللي عملته في Supabase.
              </p>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder="إيميل الأدمن" dir="ltr"
                className="mt-5 w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-3.5 text-left font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") void loginWithEmail(); }}
                placeholder="الباسورد" dir="ltr"
                className="mt-3 w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-3.5 text-left font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
              {state === "error" && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
              <button disabled={state === "loading" || !email || !password}
                onClick={() => void loginWithEmail()}
                className="mt-5 w-full rounded-full bg-brand-500 py-4 text-lg font-extrabold text-white shadow-glow transition hover:bg-brand-600 disabled:opacity-50">
                {state === "loading" ? "جاري تسجيل الدخول…" : "تسجيل الدخول"}
              </button>
            </>
          ) : (
          <>
          <p className="mt-2 font-medium text-navy-700/85">
            اكتب مفتاح الأدمن اللي حطيته في كود Apps Script (ADMIN_TOKEN).
            المفتاح بيتخزن في متصفحك بس.
          </p>
          <input type="password" value={token} onChange={(e) => setToken(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { localStorage.setItem(TOKEN_KEY, token); void load(token); } }}
            placeholder="مفتاح الأدمن" dir="ltr"
            className="mt-5 w-full rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-3.5 text-left font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
          {state === "error" && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
          <button disabled={state === "loading" || !token}
            onClick={() => { localStorage.setItem(TOKEN_KEY, token); void load(token); }}
            className="mt-5 w-full rounded-full bg-brand-500 py-4 text-lg font-extrabold text-white shadow-glow transition hover:bg-brand-600 disabled:opacity-50">
            {state === "loading" ? "جاري التحميل…" : "افتح الحجوزات"}
          </button>
          </>
          )}
        </div>
      </main>
    );
  }

  const TITLES: Record<typeof tab, string> = {
    overview: "📊 نظرة عامة",
    bookings: "📋 الحجوزات",
    projects: "🏆 مشاريع طلابنا",
    operations: "🎓 الطلاب والجروبات",
    payments: "🧾 الاشتراكات والدفع",
    teachers: "👨‍🏫 المدرسين",
    activity: "📜 نشاط الطلاب",
    expenses: "💸 النفقات والمرتبات",
    analytics: "📈 إحصائيات الموقع",
  };
  const navItem = (key: typeof tab, label: string, badge?: number) => (
    <button key={key} onClick={() => setTab(key)}
      className={`flex w-full items-center justify-between gap-2 whitespace-nowrap rounded-2xl px-4 py-3 text-start font-extrabold transition ${
        tab === key
          ? "bg-brand-500 text-white shadow-glow"
          : "text-navy-800 hover:bg-navy-50"
      }`}>
      <span>{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${
          tab === key ? "bg-white text-brand-600" : "bg-brand-500 text-white"}`}>
          {badge} جديد
        </span>
      )}
    </button>
  );
  const navCategory = (label: string) => (
    <p className="px-4 pb-1 pt-4 text-sm font-extrabold text-navy-700/60">{label}</p>
  );

  return (
    <main dir="rtl" className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-6 lg:flex-row">
        {/* ---------- القائمة الجانبية ---------- */}
        <aside className="shrink-0 lg:sticky lg:top-6 lg:w-72 lg:self-start">
          <div className="rounded-[1.6rem] bg-white p-3 shadow ring-1 ring-navy-100/70">
            <p className="px-4 pb-1 pt-2 text-xl font-extrabold text-navy-900">🛠️ أدمن Mindivora</p>
            <nav className="flex gap-1 overflow-x-auto lg:block lg:overflow-visible">
              <div className="min-w-max lg:min-w-0">
                {navCategory("⚙️ التشغيل")}
                {navItem("overview", "📊 نظرة عامة")}
                {navItem("operations", "🎓 الطلاب والجروبات")}
                {navItem("teachers", "👨‍🏫 المدرسين")}
                {navItem("payments", "🧾 الاشتراكات والدفع")}
                {navItem("activity", "📜 نشاط الطلاب")}
                {navItem("expenses", "💸 النفقات والمرتبات")}
              </div>
              <div className="min-w-max lg:min-w-0">
                {navCategory("📥 وارد")}
                {navItem("bookings", "📋 الحجوزات", newCount + incompleteCount)}
              </div>
              <div className="min-w-max lg:min-w-0">
                {navCategory("🌐 الموقع")}
                {navItem("projects", "🏆 مشاريع طلابنا")}
                {navItem("analytics", "📈 إحصائيات الموقع")}
              </div>
            </nav>
            <div className="mt-4 space-y-2 border-t border-navy-100/70 px-1 pt-4">
              <button onClick={() => void (supabaseMode ? loadFromSupabase() : load(token))}
                className="w-full rounded-full bg-white px-5 py-2.5 font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400">
                ↻ تحديث البيانات
              </button>
              {supabaseMode && isSheetConfigured() && tab === "bookings" && (
                <button onClick={() => setShowSheetMerge((v) => !v)}
                  className="w-full rounded-full bg-white px-5 py-2.5 font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400">
                  دمج حجوزات الشيت
                </button>
              )}
              <button onClick={() => {
                  if (supabaseMode) void adminSignOut();
                  localStorage.removeItem(TOKEN_KEY); setUnlocked(false); setToken(""); setSheetToken(""); setPassword("");
                }}
                className="w-full rounded-full bg-white px-5 py-2.5 font-bold text-red-600 ring-1 ring-navy-100 transition hover:ring-red-300">
                {supabaseMode ? "تسجيل خروج" : "قفل"}
              </button>
            </div>
          </div>
        </aside>

        {/* ---------- المحتوى: البيانات والتحليل ---------- */}
        <section className="min-w-0 flex-1">
          <h1 className="text-3xl font-extrabold text-navy-900">
            {TITLES[tab]}
            {tab === "bookings" && (
              <span className="ms-2 text-lg font-bold text-navy-700/70">({bookings.length})</span>
            )}
          </h1>

      {supabaseMode && showSheetMerge && tab === "bookings" && (
        <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 ring-1 ring-navy-100/70">
          <p className="font-semibold text-navy-800">الحجوزات القديمة اللي اتسجلت في Google Sheet قبل Supabase:</p>
          <input type="password" value={sheetToken} onChange={(e) => setSheetToken(e.target.value)}
            placeholder="مفتاح الشيت (ADMIN_TOKEN)" dir="ltr"
            className="min-w-56 flex-1 rounded-xl border border-navy-100 bg-[#fbfdff] px-4 py-2.5 text-left font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
          <button disabled={!sheetToken || state === "loading"} onClick={() => void mergeSheetBookings()}
            className="rounded-full bg-brand-500 px-6 py-2.5 font-extrabold text-white transition hover:bg-brand-600 disabled:opacity-50">
            ادمج الحجوزات
          </button>
          {state === "error" && <p className="w-full rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
        </div>
      )}

      {tab === "overview" ? (
        <>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-[1.6rem] bg-white p-5 shadow ring-1 ring-navy-100/70">
              <p className="text-3xl">📋</p>
              <p className="mt-2 text-3xl font-extrabold text-navy-900">{newCount}</p>
              <p className="font-extrabold text-navy-800">حجوزات جديدة</p>
              <p className="mt-0.5 text-sm font-medium text-navy-700/75">
                {newCount > 0 ? "وصلت من الموقع ومستنية تبص عليها" : "ما فيش حجوزات جديدة مستنية"}
              </p>
            </div>
            <div className="rounded-[1.6rem] bg-white p-5 shadow ring-1 ring-navy-100/70">
              <p className="text-3xl">✅</p>
              <p className="mt-2 text-3xl font-extrabold text-navy-900">
                {bookings.filter((b) => b.status === "مؤكد").length}
              </p>
              <p className="font-extrabold text-navy-800">حجز مؤكد</p>
              <p className="mt-0.5 text-sm font-medium text-navy-700/75">
                و{bookings.filter((b) => b.status === "تم التواصل").length} تم التواصل معاهم
              </p>
            </div>
            <button onClick={() => { setStatusFilter("حجز لم يكتمل"); setTab("bookings"); }}
              className="rounded-[1.6rem] bg-amber-50 p-5 text-start ring-1 ring-amber-300 transition hover:bg-amber-100">
              <p className="text-3xl">⚠️</p>
              <p className="mt-2 text-3xl font-extrabold text-amber-900">{incompleteCount}</p>
              <p className="font-extrabold text-amber-900">حجز لم يكتمل</p>
              <p className="mt-0.5 text-sm font-medium text-amber-800/80">
                {incompleteCount > 0 ? "بدأوا الحجز ووقفوا — كلمهم على أرقامهم" : "ما فيش محاولات حجز ناقصة"}
              </p>
            </button>
            <button onClick={() => setTab("bookings")}
              className="rounded-[1.6rem] bg-brand-500 p-5 text-start shadow-glow transition hover:bg-brand-600">
              <p className="text-3xl">📥</p>
              <p className="mt-2 text-2xl font-extrabold text-white">افتح الحجوزات</p>
              <p className="mt-0.5 text-sm font-bold text-white/85">الوارد من الموقع، راجعه وغيّر حالاته</p>
            </button>
          </div>
          {supabaseMode
            ? <PortalManager section="overview" />
            : (
              <p className="mt-6 rounded-2xl bg-amber-50 px-5 py-4 font-semibold text-amber-800 ring-1 ring-amber-200">
                بيانات الطلاب والجروبات والمدرسين محتاجة Supabase متظبط ومسجل دخولك بحساب الأدمن.
              </p>
            )}
        </>
      ) : tab === "projects" ? (
        <div className="mt-6"><StudentProjectsManager /></div>
      ) : tab === "analytics" ? (
        supabaseMode ? (
          <div className="mt-6 space-y-6"><SteamivoraStatsOverview /><AnalyticsOverview /></div>
        ) : (
          <p className="mt-6 rounded-2xl bg-amber-50 px-5 py-4 font-semibold text-amber-800 ring-1 ring-amber-200">
            إحصائيات الموقع محتاجة Supabase متظبط ومسجل دخولك بحساب الأدمن.
          </p>
        )
      ) : tab === "operations" || tab === "teachers" || tab === "activity" || tab === "payments" || tab === "expenses" ? (
        supabaseMode ? <PortalManager section={tab} /> : (
          <p className="mt-6 rounded-2xl bg-amber-50 px-5 py-4 font-semibold text-amber-800 ring-1 ring-amber-200">
            قسم التشغيل والمدرسين محتاج Supabase متظبط ومسجل دخولك بحساب الأدمن.
          </p>
        )
      ) : (
      <>
      {!isSheetConfigured() && (
        <p className="mt-4 rounded-2xl bg-amber-50 px-5 py-4 font-semibold text-amber-800 ring-1 ring-amber-200">
          ⚠️ وضع تجريبي: رابط Google Sheet لسه مش محطوط في config/site.config.ts،
          فالحجوزات اللي شايفها متسجلة في المتصفح ده بس. حط الرابط عشان الحجوزات توصلك من أي زائر.
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-3">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="🔍 دور باسم الطالب / ولي الأمر / رقم التليفون"
          className="min-w-64 flex-1 rounded-xl border border-navy-100 bg-white px-4 py-3 font-medium outline-none focus:border-brand-500 focus:ring-4 focus:ring-brand-100" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-navy-100 bg-white px-4 py-3 font-bold outline-none">
          {["الكل", ...STATUSES].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={courseFilter} onChange={(e) => setCourseFilter(e.target.value)}
          className="rounded-xl border border-navy-100 bg-white px-4 py-3 font-bold outline-none">
          {courses.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {state === "loading" && <p className="mt-10 text-center font-bold text-navy-700">جاري تحميل الحجوزات…</p>}
      {state !== "loading" && visible.length === 0 && (
        <p className="mt-10 rounded-3xl bg-white p-10 text-center font-bold text-navy-700 ring-1 ring-navy-100/70">
          مفيش حجوزات مطابقة لحد دلوقتي.
        </p>
      )}

      <div className="mt-6 space-y-4">
        {visible.map((b) => (
          <article key={b.id} className={`rounded-3xl p-5 shadow-sm ring-1 sm:p-6 ${isIncomplete(b) ? "bg-amber-50/70 ring-amber-300" : "bg-white ring-navy-100/70"}`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-navy-900">{b.studentName} <span className="text-base font-bold text-navy-700/70">({b.studentAge} سنة)</span></h2>
                <p className="mt-1 font-semibold text-navy-800">📚 {b.course} — {b.level.replace(/^⚠️ محاولة حجز لم تكتمل — /, "")} · 🏷 {b.price}</p>
                {isIncomplete(b) && (
                  <p className="mt-2 inline-block rounded-full bg-amber-200 px-3 py-1 text-sm font-extrabold text-amber-900">
                    ⚠️ حجز لم يكتمل — بدأ الحجز ووقف، كلمه على رقمه
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-sm font-extrabold ring-1 ${STATUS_CLS[displayStatus(b)] ?? STATUS_CLS["جديد"]}`}>{displayStatus(b)}</span>
                <select value={displayStatus(b)} onChange={(e) => void changeStatus(b.id, e.target.value)}
                  className="rounded-xl border border-navy-100 bg-white px-3 py-2 text-sm font-bold outline-none" aria-label="تغيير الحالة">
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>
            <div className="mt-3 grid gap-1.5 font-medium text-navy-800 sm:grid-cols-2">
              <p>🧑 ولي الأمر: {b.parentName}</p>
              <p>📱 التليفون: <a href={`tel:${b.phone}`} dir="ltr" className="font-bold text-brand-600 hover:underline">{b.phone}</a></p>
              <p>🕐 المواعيد المناسبة: {b.availability || "-"}</p>
              <p>🗓 وصل: {new Date(b.submittedAt).toLocaleString("ar-EG")}</p>
              {b.notes && <p className="sm:col-span-2">📝 ملاحظات: {b.notes}</p>}
            </div>
          </article>
        ))}
      </div>
      </>
      )}
        </section>
      </div>
    </main>
  );
}
