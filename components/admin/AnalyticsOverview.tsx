"use client";
/** بطاقات زوار الموقع في صفحة إحصائيات الموقع — من جدول page_views في Supabase. */
import { useEffect, useState } from "react";
import { fetchAnalytics, type AnalyticsSummary } from "@/lib/supabase/analytics";

const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";
const deviceLabel: Record<string, string> = {
  mobile: "📱 موبايل", tablet: "📲 تابلت", desktop: "💻 كمبيوتر",
};
const pageLabel = (p: string) =>
  p === "/" ? "الصفحة الرئيسية" : p.replace(/^\//, "").replace(/\/$/, "") || p;

export default function AnalyticsOverview() {
  const [data, setData] = useState<AnalyticsSummary | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    void fetchAnalytics().then((d) => { if (alive) setData(d); }, () => { if (alive) setData(null); });
    return () => { alive = false; };
  }, []);

  if (data === undefined) return null;
  if (data === null) {
    return (
      <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
        ⚠️ إحصائيات الزوار لسه ما اتفعلتش. شغل ملف supabase/analytics.sql مرة واحدة
        في SQL Editor، وبعدها أرقام زوار الموقع هتظهر هنا على طول.
      </p>
    );
  }
  const stat = (icon: string, label: string, value: number, hint: string) => (
    <div className={cardCls}>
      <p className="text-sm font-extrabold text-navy-700/80">{icon} {label}</p>
      <p className="mt-1 text-3xl font-extrabold text-navy-900">{value.toLocaleString("ar-EG")}</p>
      <p className="mt-1 text-sm font-medium text-navy-700/80">{hint}</p>
    </div>
  );
  const list = (title: string, rows: { label: string; views: number }[], empty: string) => (
    <section className={cardCls}>
      <h2 className="text-xl font-extrabold text-navy-900">{title}</h2>
      {rows.length === 0
        ? <p className="mt-3 font-medium text-navy-700/85">{empty}</p>
        : (
          <ul className="mt-4 divide-y divide-navy-100/70">
            {rows.map((r) => (
              <li key={r.label} className="flex items-center justify-between gap-2 py-2.5 font-bold text-navy-900">
                <span dir="auto" className="truncate">{r.label}</span>
                <span className="shrink-0 font-medium text-navy-700/80">{r.views.toLocaleString("ar-EG")} مشاهدة</span>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stat("👀", "زوار اليوم", data.visitorsToday, "زائر مختلف دخل الموقع النهاردة")}
        {stat("📅", "زوار الأسبوع", data.visitorsWeek, "زائر مختلف في آخر ٧ أيام")}
        {stat("🗓️", "زوار الشهر", data.visitorsMonth, "زائر مختلف في آخر ٣٠ يوم")}
        {stat("📄", "مشاهدات الصفحات", data.totalViews, `${data.viewsMonth.toLocaleString("ar-EG")} مشاهدة في آخر ٣٠ يوم`)}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        {list("🔥 أكتر صفحات اتشافت", data.topPages.map((p) => ({ label: pageLabel(p.path), views: p.views })),
          "لسه ما فيش زيارات متسجلة.")}
        {list("🧭 الزوار جايين منين", data.sources.map((s) => ({ label: s.source, views: s.views })),
          "لسه ما فيش زيارات متسجلة.")}
        {list("📱 الأجهزة", data.devices.map((d) => ({ label: deviceLabel[d.device] ?? d.device, views: d.views })),
          "لسه ما فيش زيارات متسجلة.")}
      </div>
    </>
  );
}
