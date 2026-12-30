"use client";
/**
 * أرقام تطبيق Steamivora — للهوست بس، جوه أدمن Mindivora.
 * التطبيق بيبعت ping صامت عند الفتح وheartbeat كل ٥ دقائق أثناء
 * التشغيل (معرّف جهاز عشوائي + النسخة بس) والمستخدم ما بيشوفش أي
 * حاجة. القراءة من دوال steamivora_* المحمية بـ is_admin() في
 * Supabase. عدد التنزيلات من GitHub Releases العامة (أصول .exe).
 */
import { useEffect, useState } from "react";
import { getSupabase } from "@/lib/supabase/client";

type Stats = {
  total: number; activeNow: number | null; activeToday: number | null;
  active7: number; active30: number;
  versions: { version: string; devices: number }[];
};
type Device = {
  device_id: string; app_version: string;
  first_seen_at: string; last_seen_at: string; launch_count: number;
};
type Downloads = { total: number; perVersion: { tag: string; count: number }[] };

const cardCls = "rounded-[1.6rem] bg-white p-6 shadow ring-1 ring-navy-100/70";
const num = (v: number) => v.toLocaleString("ar-EG");

function relativeAr(iso: string): string {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (mins < 1) return "دلوقتي";
  if (mins < 60) return `من ${num(mins)} دقيقة`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `من ${num(hours)} ساعة`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "من يوم" : `من ${num(days)} يوم`;
}

function statusOf(d: Device): { label: string; cls: string } {
  const ageMin = (Date.now() - new Date(d.last_seen_at).getTime()) / 60000;
  if (ageMin <= 15) return { label: "🟢 نشط دلوقتي", cls: "bg-emerald-50 text-emerald-800 ring-emerald-200" };
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  if (new Date(d.last_seen_at) >= startOfDay)
    return { label: "🟡 نشط النهاردة", cls: "bg-amber-50 text-amber-800 ring-amber-200" };
  return { label: "⚪ غير نشط", cls: "bg-slate-50 text-slate-600 ring-slate-200" };
}

export default function SteamivoraStatsOverview() {
  const [stats, setStats] = useState<Stats | null | undefined>(undefined);
  const [devices, setDevices] = useState<Device[] | null>(null);
  const [downloads, setDownloads] = useState<Downloads | null>(null);
  const [needsSql, setNeedsSql] = useState(false);

  useEffect(() => {
    let alive = true;
    // عدد التنزيلات من GitHub Releases — لو فشل، الصفحة تكمل عادي.
    void fetch("https://api.github.com/repos/abdo6565d/Steam-Lab/releases?per_page=100")
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((releases: { tag_name: string; assets?: { name: string; download_count: number }[] }[]) => {
        if (!alive || !Array.isArray(releases)) return;
        const perVersion = releases.map((rel) => ({
          tag: rel.tag_name,
          count: (rel.assets ?? [])
            .filter((a) => a.name.toLowerCase().endsWith(".exe"))
            .reduce((sum, a) => sum + (a.download_count ?? 0), 0),
        }));
        setDownloads({ total: perVersion.reduce((s, v) => s + v.count, 0), perVersion });
      })
      .catch(() => { /* التنزيلات اختيارية، باقي الصفحة شغال */ });

    const sb = getSupabase();
    if (!sb) { setStats(null); return; }
    void (async () => {
      // النسخة الموسّعة أولًا؛ لو SQL الجديد لسه ما اتشغّلش نرجع للقديمة.
      const v2 = await sb.rpc("steamivora_device_stats_v2").then(
        (r) => r, () => ({ data: null, error: new Error("rpc") }));
      if (!alive) return;
      const row2 = Array.isArray(v2.data) ? v2.data[0] : v2.data;
      if (!v2.error && row2) {
        setStats({
          total: Number(row2.total_devices ?? 0),
          activeNow: Number(row2.active_now ?? 0),
          activeToday: Number(row2.active_today ?? 0),
          active7: Number(row2.active_7d ?? 0),
          active30: Number(row2.active_30d ?? 0),
          versions: Array.isArray(row2.versions)
            ? row2.versions.map((v: { version: string; devices: number }) =>
                ({ version: String(v.version || "—"), devices: Number(v.devices ?? 0) }))
            : [],
        });
      } else {
        const old = await sb.rpc("steamivora_device_stats").then(
          (r) => r, () => ({ data: null, error: new Error("rpc") }));
        if (!alive) return;
        const row = Array.isArray(old.data) ? old.data[0] : old.data;
        if (old.error || !row) { setStats(null); return; }
        setNeedsSql(true);
        setStats({
          total: Number(row.total_devices ?? 0), activeNow: null, activeToday: null,
          active7: Number(row.active_7d ?? 0), active30: Number(row.active_30d ?? 0),
          versions: [],
        });
      }
      const list = await sb.rpc("steamivora_devices_list", { p_limit: 200 }).then(
        (r) => r, () => ({ data: null, error: new Error("rpc") }));
      if (!alive) return;
      if (!list.error && Array.isArray(list.data)) setDevices(list.data as Device[]);
      else setNeedsSql(true);
    })();
    return () => { alive = false; };
  }, []);

  if (stats === undefined && !downloads) return null;
  const stat = (icon: string, label: string, value: string, hint: string) => (
    <div className={cardCls}>
      <p className="text-sm font-extrabold text-navy-700/80">{icon} {label}</p>
      <p className="mt-1 text-3xl font-extrabold text-navy-900">{value}</p>
      <p className="mt-1 text-sm font-medium text-navy-700/80">{hint}</p>
    </div>
  );
  return (
    <section className="space-y-4">
      <h2 className="text-xl font-extrabold text-navy-900">🖥️ تطبيق Steamivora على الكمبيوتر</h2>
      {stats === null && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
          ⚠️ عدّاد أجهزة Steamivora لسه ما اتفعلش. شغل ملف supabase/steamivora-device-stats.sql
          مرة واحدة في SQL Editor، وبعدها أرقام التطبيق هتظهر هنا على طول.
        </p>
      )}
      {needsSql && stats !== null && (
        <p className="rounded-xl bg-amber-50 px-4 py-3 font-bold text-amber-800 ring-1 ring-amber-200">
          ⚠️ شغل ملف supabase/steamivora-device-stats.sql المحدّث مرة واحدة في SQL Editor
          عشان قائمة الأجهزة و«نشط دلوقتي» والنسخ يظهروا هنا.
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {downloads && stat("⬇️", "إجمالي التنزيلات", num(downloads.total),
          downloads.perVersion.map((v) => `${v.tag}: ${num(v.count)}`).join(" · ") || "من GitHub Releases")}
        {stats && stats.activeNow !== null && stat("🟢", "نشط دلوقتي", num(stats.activeNow),
          "جهاز التطبيق شغال عليه دلوقتي (آخر ظهور خلال ١٥ دقيقة)")}
        {stats && stat("💻", "إجمالي الأجهزة", num(stats.total),
          "جهاز عمل setup وفتح التطبيق مرة على الأقل")}
        {stats && stats.activeToday !== null && stat("☀️", "نشطة النهاردة", num(stats.activeToday),
          "جهاز ظهر النهاردة")}
        {stats && stat("📅", "نشطة آخر ٧ أيام", num(stats.active7),
          "جهاز فتح التطبيق في آخر ٧ أيام")}
        {stats && stat("🗓️", "نشطة آخر ٣٠ يوم", num(stats.active30),
          "جهاز فتح التطبيق في آخر ٣٠ يوم")}
      </div>
      {stats && stats.versions.length > 0 && (
        <div className={cardCls}>
          <p className="text-sm font-extrabold text-navy-700/80">🏷️ الأجهزة حسب نسخة التطبيق</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {stats.versions.map((v) => (
              <span key={v.version}
                className="rounded-full bg-navy-50 px-3 py-1 text-sm font-bold text-navy-900 ring-1 ring-navy-100">
                نسخة {v.version}: {num(v.devices)} جهاز
              </span>
            ))}
          </div>
        </div>
      )}
      {devices && devices.length > 0 && (
        <div className={cardCls}>
          <p className="text-sm font-extrabold text-navy-700/80">
            👥 الأجهزة ({num(devices.length)}) — مرتبة بآخر ظهور
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-start text-navy-700/70">
                  <th className="py-2 pe-3 font-extrabold">الجهاز</th>
                  <th className="py-2 pe-3 font-extrabold">النسخة</th>
                  <th className="py-2 pe-3 font-extrabold">آخر ظهور</th>
                  <th className="py-2 pe-3 font-extrabold">مرات الفتح</th>
                  <th className="py-2 font-extrabold">الحالة</th>
                </tr>
              </thead>
              <tbody>
                {devices.map((d) => {
                  const st = statusOf(d);
                  return (
                    <tr key={d.device_id} className="border-t border-navy-100/70">
                      <td className="py-2 pe-3 font-mono text-navy-900" dir="ltr">
                        {d.device_id.slice(0, 8)}…
                      </td>
                      <td className="py-2 pe-3 font-bold text-navy-900">{d.app_version || "—"}</td>
                      <td className="py-2 pe-3 text-navy-700/90">{relativeAr(d.last_seen_at)}</td>
                      <td className="py-2 pe-3 text-navy-700/90">{num(Number(d.launch_count ?? 0))}</td>
                      <td className="py-2">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${st.cls}`}>
                          {st.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
      {devices && devices.length === 0 && (
        <p className="rounded-xl bg-slate-50 px-4 py-3 font-bold text-slate-600 ring-1 ring-slate-200">
          لسه مفيش أجهزة ظهرت. أول جهاز يفتح التطبيق وهو أونلاين هيظهر هنا.
        </p>
      )}
    </section>
  );
}
