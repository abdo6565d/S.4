"use client";
/**
 * أرقام تطبيق Steamivora — للهوست بس، جوه أدمن Mindivora.
 * التطبيق بيبعت ping صامت (معرّف جهاز عشوائي + النسخة) والمستخدم
 * ما بيشوفش أي حاجة. القراءة من دالة steamivora_device_stats
 * المحمية بـ is_admin() في Supabase.
 */
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

type Stats = { total: number; active7: number; active30: number };

const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";

export default function SteamivoraStatsOverview() {
  const [data, setData] = useState<Stats | null | undefined>(undefined);
  useEffect(() => {
    let alive = true;
    const sb = getSupabase();
    if (!sb) { setData(null); return; }
    void sb.rpc("steamivora_device_stats").then(({ data: rows, error }) => {
      if (!alive) return;
      const row = Array.isArray(rows) ? rows[0] : rows;
      if (error || !row) { setData(null); return; }
      setData({
        total: Number(row.total_devices ?? 0),
        active7: Number(row.active_7d ?? 0),
        active30: Number(row.active_30d ?? 0),
      });
    }, () => { if (alive) setData(null); });
    return () => { alive = false; };
  }, []);

  if (data === undefined) return null;
  if (data === null) {
    return (
      <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
        ⚠️ عدّاد أجهزة Steamivora لسه ما اتفعلش. شغل ملف supabase/steamivora-device-stats.sql
        مرة واحدة في SQL Editor، وبعدها أرقام التطبيق هتظهر هنا على طول.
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
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-extrabold text-navy-900">🖥️ تطبيق Steamivora على الكمبيوتر</h2>
      <div className="grid gap-4 sm:grid-cols-3">
        {stat("⬇️", "إجمالي الأجهزة", data.total, "جهاز عمل setup وفتح التطبيق مرة على الأقل")}
        {stat("📅", "نشطة آخر ٧ أيام", data.active7, "جهاز فتح التطبيق في آخر ٧ أيام")}
        {stat("🗓️", "نشطة آخر ٣٠ يوم", data.active30, "جهاز فتح التطبيق في آخر ٣٠ يوم")}
      </div>
    </section>
  );
}
