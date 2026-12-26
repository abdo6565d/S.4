"use client";
/**
 * تقارير الطالب التفاعلية «رحلة تقدمي»: الطالب يشوف أحدث تقرير
 * منشور بس لكل كورس/مدرس — أول ما تقرير شهر جديد يتنشر، اللي قبله
 * يختفي من عنده تلقائيًا (السجل نفسه ما بيتمسحش: تاريخه الكامل
 * ثابت عند المدرس والأدمن وفي صفحة «تطوري»). خريطة مستويات
 * (مكتمل/أنت هنا/مقفول)، حلقة تقدم، XP، شارات، مهارات، PDF.
 */
import { useMemo, useRef, useState } from "react";
import Image from "next/image";
import { asset } from "@/lib/asset";
import type { StudentReport } from "@/lib/supabase/portal";
import { downloadReportPdf } from "@/lib/reportPdf";

const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";

export const reportXp = (r: StudentReport) =>
  Math.max(0, (r.level_number - 1)) * 500 + r.project_progress * 5
  + r.attendance_present * 25
  + (r.skills ?? []).reduce((s, x) => s + x.score * 10, 0);

function badges(r: StudentReport) {
  const avg = (r.skills ?? []).length
    ? (r.skills ?? []).reduce((s, x) => s + x.score, 0) / (r.skills ?? []).length : 0;
  return [
    { icon: "🏅", label: "أول مستوى اكتمل", on: r.level_number > 1 },
    { icon: "🚀", label: "نجم صاعد", on: avg >= 4 },
    { icon: "🔥", label: "حضور منتظم", on: r.attendance_total > 0 && r.attendance_present / r.attendance_total >= 0.85 },
    { icon: "🏆", label: "بطل المشروع", on: r.project_progress >= 100 },
    { icon: "👑", label: "وصل لخط النهاية", on: r.level_number >= r.total_levels },
  ];
}

function ReportCard({ r, studentName, teacherName }: {
  r: StudentReport; studentName: string; teacherName: string;
}) {
  const overall = Math.min(100, Math.round(
    (((r.level_number - 1) + r.project_progress / 100) / Math.max(1, r.total_levels)) * 100));
  const xp = reportXp(r);
  const xpNext = r.level_number * 500 + 500;
  const ring = 2 * Math.PI * 34;
  const cardRef = useRef<HTMLElement | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState("");
  return (
    <article ref={cardRef} className={`${cardCls} overflow-hidden !p-0`}>
      <div className="bg-navy-900 p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Image src={asset("/logo/mindivora-logo-light.png")} alt="Mindivora" width={150} height={90} className="h-12 w-auto" />
          <span className="rounded-full bg-brand-500 px-4 py-1.5 font-extrabold">
            {r.course} · المستوى {r.level_number} من {r.total_levels}
          </span>
        </div>
        <h3 className="mt-4 text-2xl font-extrabold">🗺️ رحلة تقدمي — {studentName}</h3>
        <p className="mt-1 font-bold text-brand-100">
          تقرير شهر <span dir="ltr">{r.month}</span> · 👨‍🏫 مدرسك: {teacherName}
          {!r.student_read && <span className="ms-2 rounded-full bg-red-500 px-3 py-0.5 text-sm font-extrabold text-white">جديد ✨</span>}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-6">
          <div className="relative h-24 w-24">
            <svg viewBox="0 0 84 84" className="h-24 w-24 -rotate-90">
              <circle cx="42" cy="42" r="34" fill="none" stroke="#ffffff33" strokeWidth="9" />
              <circle cx="42" cy="42" r="34" fill="none" stroke="#f97316" strokeWidth="9"
                strokeLinecap="round" strokeDasharray={ring}
                strokeDashoffset={ring * (1 - overall / 100)} />
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-xl font-extrabold">{overall}%</span>
          </div>
          <div className="min-w-56 flex-1">
            <p className="font-extrabold">⭐ نقاط الخبرة XP: {xp.toLocaleString("ar-EG")} / {xpNext.toLocaleString("ar-EG")} للمستوى الجاي</p>
            <div className="mt-2 h-4 overflow-hidden rounded-full bg-white/20">
              <div className="h-full rounded-full bg-brand-500 transition-all"
                style={{ width: `${Math.min(100, (xp / xpNext) * 100)}%` }} />
            </div>
            <p className="mt-2 font-bold text-brand-100">
              {r.level_number >= r.total_levels
                ? "👑 أنت في آخر مستوى، خط النهاية قرب!"
                : `باقي ${100 - r.project_progress}% بس على فتح المستوى ${r.level_number + 1}، كمّل يا بطل 💪`}
            </p>
          </div>
        </div>
        {/* خريطة الرحلة */}
        <div className="mt-6 flex items-start justify-between gap-1" dir="ltr">
          {Array.from({ length: r.total_levels }, (_, i) => i + 1).map((lv) => {
            const done = lv < r.level_number;
            const current = lv === r.level_number;
            return (
              <div key={lv} className="flex flex-1 flex-col items-center text-center">
                <span className={`flex h-12 w-12 items-center justify-center rounded-full text-lg font-extrabold ring-4 transition ${
                  done ? "bg-emerald-500 text-white ring-emerald-300/50"
                  : current ? "animate-pulse bg-brand-500 text-white ring-brand-300"
                  : "bg-white/15 text-white/70 ring-white/20"}`}>
                  {done ? "✓" : current ? "📍" : lv === r.total_levels ? "👑" : "🔒"}
                </span>
                <span className="mt-1.5 text-xs font-extrabold" dir="rtl">
                  {current ? "أنت هنا" : `مستوى ${lv}`}
                </span>
                {current && (
                  <span className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                    <span className="block h-full bg-brand-400" style={{ width: `${r.project_progress}%` }} />
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-5 p-6">
        <div>
          <h4 className="font-extrabold text-navy-900">⭐ مهاراتي</h4>
          <ul className="mt-2 space-y-2">
            {(r.skills ?? []).map((s) => (
              <li key={s.name} className="flex items-center gap-3">
                <span className="w-44 shrink-0 font-bold text-navy-800">{s.name}</span>
                <span className="h-3 flex-1 overflow-hidden rounded-full bg-navy-50">
                  <span className="block h-full rounded-full bg-brand-500" style={{ width: `${(s.score / 5) * 100}%` }} />
                </span>
                <span className="font-extrabold text-brand-600">{"★".repeat(s.score)}{"☆".repeat(5 - s.score)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="flex flex-wrap gap-2">
          {badges(r).map((b) => (
            <span key={b.label}
              className={`rounded-full px-4 py-2 font-extrabold ring-1 ${b.on
                ? "bg-amber-50 text-amber-700 ring-amber-200"
                : "bg-navy-50 text-navy-700/50 ring-navy-100"}`}>
              {b.on ? b.icon : "🔒"} {b.label}
            </span>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-emerald-50 p-4 ring-1 ring-emerald-100">
            <p className="font-extrabold text-emerald-700">💪 نقاط قوتي</p>
            <p className="mt-1 font-medium text-navy-800">{r.strengths || "—"}</p>
          </div>
          <div className="rounded-2xl bg-brand-50 p-4 ring-1 ring-brand-100">
            <p className="font-extrabold text-brand-700">🎯 هنشتغل على</p>
            <p className="mt-1 font-medium text-navy-800">{r.improve || "—"}</p>
          </div>
          <div className="rounded-2xl bg-[#fbfdff] p-4 ring-1 ring-navy-100/70">
            <p className="font-extrabold text-navy-900">🚀 المشروع النهائي: {r.project_progress}%</p>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-navy-50">
              <div className="h-full rounded-full bg-emerald-500" style={{ width: `${r.project_progress}%` }} />
            </div>
            {r.project_note && <p className="mt-2 font-medium text-navy-800">{r.project_note}</p>}
          </div>
          <div className="rounded-2xl bg-[#fbfdff] p-4 ring-1 ring-navy-100/70">
            <p className="font-extrabold text-navy-900">✅ الحضور</p>
            <p className="mt-1 font-medium text-navy-800">
              {r.attendance_total
                ? `${r.attendance_present} حضور من ${r.attendance_total} سيشن (${Math.round((r.attendance_present / r.attendance_total) * 100)}%)`
                : "لسه ما فيش سيشنز مسجلة الشهر ده"}
            </p>
            {r.level_label && <p className="mt-1 font-bold text-brand-600">{r.level_label}</p>}
          </div>
        </div>
        {r.comment && (
          <div className="rounded-2xl bg-navy-900 p-5 text-white">
            <p className="font-extrabold">💬 كلمة {teacherName}</p>
            <p className="mt-1 font-medium">{r.comment}</p>
          </div>
        )}
        {r.next_steps && (
          <p className="font-medium text-navy-800"><b className="text-navy-900">⏭️ الخطوات الجاية:</b> {r.next_steps}</p>
        )}
        {r.level_number < r.total_levels && (
          <div className="rounded-2xl bg-gradient-to-l from-brand-500 to-brand-600 p-5 text-white">
            <p className="text-lg font-extrabold">🔓 المستوى الجاي بيستناك!</p>
            <p className="font-bold">المستوى {r.level_number + 1} من {r.total_levels} في {r.course} — باقي {100 - r.project_progress}% بس وتفتحه. يلا بينا 🚀</p>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex h-16 w-16 rotate-[-8deg] items-center justify-center rounded-full text-center text-[11px] font-extrabold leading-tight text-brand-600 ring-2 ring-brand-500">
            Mindivora<br />تقرير معتمد ✓
          </span>
          <span data-pdf-hide className="flex flex-col items-end gap-1">
            <button type="button" disabled={pdfBusy}
              className="rounded-full bg-brand-500 px-6 py-3 font-extrabold text-white transition hover:bg-brand-600 disabled:opacity-50"
              onClick={() => void (async () => {
                if (!cardRef.current) return;
                setPdfBusy(true); setPdfError("");
                try {
                  await downloadReportPdf(cardRef.current,
                    `Mindivora-Report-${r.course.replace(/\s+/g, "-")}-${r.month}`);
                } catch { setPdfError("تحميل الـPDF ما تمش، جرب تاني."); }
                finally { setPdfBusy(false); }
              })()}>
              {pdfBusy ? "بيجهز الـPDF…" : "⬇️ تحميل التقرير PDF"}
            </button>
            {pdfError && <span className="text-sm font-bold text-red-600">{pdfError}</span>}
          </span>
        </div>
      </div>
    </article>
  );
}

export default function StudentReports({ reports, studentName, teacherNames }: {
  reports: StudentReport[];
  studentName: string;
  teacherNames: Record<string, string>;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  // تجميع بالكورس + المدرس: تقرير كل كورس من كل مدرس بيتعامل معاه لوحده.
  const groups = useMemo(() => {
    // أحدث شهر منشور بس لكل كورس/مدرس؛ القديم يفضل باين لحد ما
    // تقرير الشهر الجديد يتنشر، وبعدها يختفي من هنا ويعيش في «تطوري».
    const latest = new Map<string, StudentReport>();
    for (const r of reports) {
      if (!r.published) continue;
      const key = `${r.course}|${r.teacher_id}`;
      const cur = latest.get(key);
      if (!cur || r.month > cur.month) latest.set(key, r);
    }
    return [...latest.entries()].map(([key, r]) => [key, [r]] as [string, StudentReport[]]);
  }, [reports]);

  if (!reports.length) {
    return (
      <div className={cardCls}>
        <p className="font-medium text-navy-700/85">
          لسه ما فيش تقارير منشورة ليك. أول ما مدرسك ينشر تقريرك الشهري هيظهر هنا على طول 📋
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      {groups.map(([key, list]) => {
        const first = list[0];
        const teacherName = teacherNames[first.teacher_id] || "مدرس الكورس";
        const unread = list.filter((r) => !r.student_read).length;
        const open = openKey === key || groups.length === 1;
        return (
          <section key={key} className="space-y-4">
            <button type="button" onClick={() => setOpenKey(open && groups.length > 1 ? null : key)}
              className="flex w-full flex-wrap items-center justify-between gap-2 rounded-[1.6rem] bg-white p-5 text-start shadow ring-1 ring-navy-100/70 transition hover:ring-brand-400">
              <span className="text-lg font-extrabold text-navy-900">
                📚 {first.course} <span className="font-bold text-navy-700/70">· 👨‍🏫 {teacherName}</span>
              </span>
              <span className="flex items-center gap-2 font-extrabold text-brand-600">
                {unread > 0 && <span className="rounded-full bg-red-500 px-3 py-1 text-sm text-white">{unread} تقرير جديد ✨</span>}
                أحدث تقرير · {first.month} {open ? "▲" : "▼"}
              </span>
            </button>
            {open && list.map((r) => (
              <ReportCard key={r.id} r={r} studentName={studentName} teacherName={teacherName} />
            ))}
          </section>
        );
      })}
    </div>
  );
}
