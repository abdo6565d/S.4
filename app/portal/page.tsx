"use client";
/**
 * بورتال الطلاب — رابط مخفي (/portal) مش مربوط في الهيدر.
 * الطالب يسجل دخوله ويشوف كورساته وجروباته والدفع والحضور،
 * ويقدر يبعت رسالة للأدمن. قراءة بس، ما يقدرش يغير بياناته.
 */
import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { asset } from "@/lib/asset";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import {
  portalSignIn, portalSignOut, hasPortalSession, fetchMyProfile,
  fetchMyEnrollments, fetchMyAttendance, fetchMyPayments, sendPortalMessage,
  currentMonth, formatTime, groupSchedule,
  type Profile, type Enrollment, type AttendanceRow, type Payment,
} from "@/lib/supabase/portal";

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

  const load = useCallback(async () => {
    setState("loading"); setError("");
    try {
      const p = await fetchMyProfile();
      if (!p) {
        setState("error");
        setError("حسابك لسه مش مربوط ببيانات طالب. كلم الإدارة تتأكد إن إيميلك مسجل عندها بنفس الإيميل ده.");
        return;
      }
      setProfile(p);
      if (p.role === "student") {
        const [enr, att, pay] = await Promise.all([
          fetchMyEnrollments(), fetchMyAttendance(),
          fetchMyPayments().catch(() => [] as Payment[]),
        ]);
        setEnrollments(enr); setAttendance(att); setPayments(pay);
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

  async function login() {
    setState("loading"); setError("");
    try { await portalSignIn(email, password); await load(); }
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
    try {
      await sendPortalMessage(profile.id, message.trim());
      setMessage(""); setSent(true);
    } catch { setError("الرسالة ما اتبعتتش، جرب تاني."); }
  }

  if (!profile) {
    return (
      <main dir="rtl" className="mx-auto max-w-md px-4 py-16">
        <div className={cardCls}>
          <div className="flex justify-center">
            <Image src={asset("/logo/mindivora-logo.png")} alt="Mindivora" width={170} height={102} className="h-16 w-auto" priority />
          </div>
          <h1 className="mt-4 text-center text-2xl font-extrabold text-navy-900">🎓 بورتال الطلاب</h1>
          <p className="mt-2 text-center font-medium text-navy-700/85">
            سجل دخولك بالإيميل والباسورد اللي الإدارة بعتتهملك.
          </p>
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

  return (
    <main dir="rtl" className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold text-navy-900">
          أهلًا {profile.name || "بيك"} 👋
        </h1>
        <button onClick={() => { void portalSignOut(); setProfile(null); }}
          className="rounded-full bg-white px-5 py-2.5 font-bold text-red-600 ring-1 ring-navy-100 transition hover:ring-red-300">
          تسجيل خروج
        </button>
      </div>

      {profile.role === "admin" ? (
        <div className={`${cardCls} mt-6`}>
          <p className="font-bold text-navy-800">أنت مسجل كأدمن. إدارة الطلاب والجروبات من صفحة الأدمن.</p>
          <a href="/admin/bookings/" className="mt-3 inline-block rounded-full bg-brand-500 px-6 py-3 font-extrabold text-white">
            افتح صفحة الأدمن
          </a>
        </div>
      ) : (
        <>
          <h2 className="mt-8 text-2xl font-extrabold text-navy-900">📚 كورساتي</h2>
          {enrollments.length === 0 && (
            <p className="mt-3 font-medium text-navy-700/85">لسه ما فيش كورسات مسجلة على حسابك. كلم الإدارة لو ده غلط.</p>
          )}
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            {enrollments.map((e) => {
              const g = e.portal_groups;
              const schedule = groupSchedule(g);
              const monthPay = payments.find(
                (p) => p.enrollment_id === e.id && p.month === currentMonth());
              const remaining = monthPay
                ? Math.max(0, Number(monthPay.amount_due) - Number(monthPay.amount_paid))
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
                    {profile.show_payment && e.show_payment && (
                      <div className="flex justify-between">
                        <dt className="text-navy-700/70">دفع شهر {monthLabel}</dt>
                        <dd className={`font-extrabold ${(monthPay?.status ?? e.payment_status) === "full" ? "text-emerald-600" : "text-amber-600"}`}>
                          {!monthPay
                            ? "لسه ما اتسجلش دفع الشهر ده"
                            : monthPay.status === "full"
                              ? "مدفوع بالكامل ✅"
                              : monthPay.status === "partial"
                                ? `جزئي — المتبقي ${remaining.toLocaleString("ar-EG")} ج.م`
                                : "لسه ما اتدفعش"}
                        </dd>
                      </div>
                    )}
                  </dl>
                  {g?.session_link && (
                    <a href={g.session_link} target="_blank" rel="noreferrer"
                      className="mt-5 block rounded-full bg-brand-500 py-3.5 text-center text-lg font-extrabold text-white shadow-glow transition hover:bg-brand-600">
                      🎟️ ادخل الجلسة
                    </a>
                  )}
                </div>
              );
            })}
          </div>

          {profile.show_attendance && (
            <>
              <h2 className="mt-10 text-2xl font-extrabold text-navy-900">
                ✅ الحضور <span className="text-lg font-bold text-navy-700/70">({presentCount} حضور من {attendance.length})</span>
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

          <h2 className="mt-10 text-2xl font-extrabold text-navy-900">✉️ ابعت رسالة للإدارة</h2>
          <div className={`${cardCls} mt-4`}>
            <textarea value={message} onChange={(e) => { setMessage(e.target.value); setSent(false); }}
              rows={4} placeholder="عندك مشكلة أو طلب؟ اكتبه هنا…"
              className={`${inputCls} resize-none`} />
            {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-3 font-semibold text-red-700">{error}</p>}
            {sent && <p className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 font-semibold text-emerald-700">وصلت رسالتك للإدارة ✅</p>}
            <button disabled={!message.trim()} onClick={() => void send()}
              className="mt-4 rounded-full bg-brand-500 px-8 py-3.5 text-lg font-extrabold text-white shadow-glow transition hover:bg-brand-600 disabled:opacity-50">
              ابعت
            </button>
          </div>
        </>
      )}
    </main>
  );
}
