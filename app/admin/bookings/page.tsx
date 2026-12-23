"use client";
/**
 * صفحة الحجوزات (أدمن) — النسخة الخفيفة.
 * الحجوزات بتتقرأ من Google Sheet عن طريق Apps Script، ومحمية بمفتاح
 * أدمن بيكتبه عبد الرحمن هنا وبيتخزن في متصفحه بس (localStorage)،
 * ومش موجود في كود الموقع العام. السكربت بيتحقق من المفتاح قبل ما
 * يرجع أي بيانات، فحتى لو حد عرف رابط الصفحة مش هيشوف الحجوزات.
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  fetchBookings, updateBookingStatus, isSheetConfigured, type BookingRecord,
} from "@/lib/booking/submit";
import StudentProjectsManager from "@/components/admin/StudentProjectsManager";

const TOKEN_KEY = "mindforge-admin-token";
const STATUSES = ["جديد", "تم التواصل", "مؤكد", "ملغي"];
const STATUS_CLS: Record<string, string> = {
  "جديد": "bg-brand-50 text-brand-600 ring-brand-100",
  "تم التواصل": "bg-amber-50 text-amber-700 ring-amber-200",
  "مؤكد": "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "ملغي": "bg-red-50 text-red-600 ring-red-200",
};

export default function AdminBookingsPage() {
  const [token, setToken] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [state, setState] = useState<"idle" | "loading" | "error">("idle");
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("الكل");
  const [courseFilter, setCourseFilter] = useState("الكل");
  const [tab, setTab] = useState<"bookings" | "projects">("bookings");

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

  useEffect(() => {
    const saved = localStorage.getItem(TOKEN_KEY) || "";
    if (saved) { setToken(saved); void load(saved); }
    else if (!isSheetConfigured()) void load("");
  }, [load]);

  const courses = useMemo(() => ["الكل", ...Array.from(new Set(bookings.map((b) => b.course)))], [bookings]);
  const visible = bookings.filter((b) =>
    (statusFilter === "الكل" || b.status === statusFilter) &&
    (courseFilter === "الكل" || b.course === courseFilter) &&
    (`${b.studentName} ${b.parentName} ${b.phone}`.includes(query.trim())));
  const newCount = bookings.filter((b) => b.status === "جديد").length;

  async function changeStatus(id: string, status: string) {
    setBookings((list) => list.map((b) => (b.id === id ? { ...b, status } : b)));
    try { await updateBookingStatus(id, status, token); } catch { /* هتتظبط مع أول تحديث */ }
  }

  if (!unlocked) {
    return (
      <main dir="rtl" className="mx-auto max-w-md px-4 py-20">
        <div className="rounded-[1.8rem] bg-white p-8 shadow ring-1 ring-navy-100/70">
          <h1 className="text-2xl font-extrabold text-navy-900">🔐 حجوزات MindForge</h1>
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
        </div>
      </main>
    );
  }

  return (
    <main dir="rtl" className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-navy-900">
          📋 الحجوزات <span className="text-lg font-bold text-navy-700/70">({bookings.length})</span>
          {newCount > 0 && <span className="ms-2 rounded-full bg-brand-500 px-3 py-1 text-sm font-extrabold text-white">{newCount} جديد</span>}
        </h1>
        <div className="flex gap-2">
          <button onClick={() => void load(token)} className="rounded-full bg-white px-5 py-2.5 font-bold text-navy-800 ring-1 ring-navy-100 transition hover:ring-brand-400">↻ تحديث</button>
          <button onClick={() => { localStorage.removeItem(TOKEN_KEY); setUnlocked(false); setToken(""); }}
            className="rounded-full bg-white px-5 py-2.5 font-bold text-red-600 ring-1 ring-navy-100 transition hover:ring-red-300">قفل</button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2 rounded-full bg-white p-1.5 ring-1 ring-navy-100/70 sm:max-w-md">
        <button onClick={() => setTab("bookings")}
          className={`rounded-full py-2.5 font-extrabold transition ${tab === "bookings" ? "bg-brand-500 text-white shadow-glow" : "text-navy-800 hover:bg-navy-50"}`}>
          📋 الحجوزات
        </button>
        <button onClick={() => setTab("projects")}
          className={`rounded-full py-2.5 font-extrabold transition ${tab === "projects" ? "bg-brand-500 text-white shadow-glow" : "text-navy-800 hover:bg-navy-50"}`}>
          🏆 مشاريع طلابنا
        </button>
      </div>

      {tab === "projects" ? (
        <div className="mt-6"><StudentProjectsManager /></div>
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
          <article key={b.id} className="rounded-3xl bg-white p-5 shadow-sm ring-1 ring-navy-100/70 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-extrabold text-navy-900">{b.studentName} <span className="text-base font-bold text-navy-700/70">({b.studentAge} سنة)</span></h2>
                <p className="mt-1 font-semibold text-navy-800">📚 {b.course} — {b.level} · 🏷 {b.price}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className={`rounded-full px-3 py-1 text-sm font-extrabold ring-1 ${STATUS_CLS[b.status] ?? STATUS_CLS["جديد"]}`}>{b.status}</span>
                <select value={b.status} onChange={(e) => void changeStatus(b.id, e.target.value)}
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
    </main>
  );
}
