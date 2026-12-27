"use client";
/**
 * إحصائيات زوار الموقع — تتبع خفيف من عندنا على Supabase،
 * من غير Google Analytics ولا أي حساب أو إعداد خارجي.
 * كل صفحة عامة بتتسجل مرة واحدة في الجلسة (session)،
 * والأدمن والبورتال مستثنيين. لو جدول page_views لسه ما اتعملش
 * (ملف supabase/analytics.sql ما اتشغلش) كل حاجة بتفشل بهدوء.
 */
import { getSupabase } from "./client";

export type PageView = {
  path: string;
  source: string;
  device: string;
  session_id: string;
  created_at: string;
};

const SESSION_KEY = "mindivora-visit-session";
const SEEN_KEY = "mindivora-visit-seen";

function sessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "";
  }
}

function deviceKind(): "mobile" | "tablet" | "desktop" {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua) || (navigator.maxTouchPoints > 1 && window.innerWidth >= 768 && window.innerWidth < 1100)) return "tablet";
  if (/Mobi|Android|iPhone/i.test(ua) || window.innerWidth < 768) return "mobile";
  return "desktop";
}

function sourceOf(referrer: string): string {
  if (!referrer) return "مباشر";
  try {
    const host = new URL(referrer).hostname.replace(/^www\./, "");
    if (host === window.location.hostname) return "من الموقع نفسه";
    if (host.includes("facebook")) return "فيسبوك";
    if (host.includes("instagram")) return "إنستجرام";
    if (host.includes("google")) return "جوجل";
    if (host.includes("youtube")) return "يوتيوب";
    if (host.includes("whatsapp") || host.includes("wa.me")) return "واتساب";
    return host;
  } catch {
    return "مباشر";
  }
}

/** تسجيل زيارة صفحة عامة — مرة واحدة لكل صفحة في الجلسة. */
export function trackPageView(path: string): void {
  if (!path || path.startsWith("/admin") || path.startsWith("/portal")) return;
  const sb = getSupabase();
  if (!sb) return;
  try {
    const seen: string[] = JSON.parse(sessionStorage.getItem(SEEN_KEY) ?? "[]");
    if (seen.includes(path)) return;
    sessionStorage.setItem(SEEN_KEY, JSON.stringify([...seen, path]));
  } catch { /* نكمل من غير منع تكرار */ }
  const referrer = document.referrer ?? "";
  void sb.from("page_views").insert({
    path: path.slice(0, 300),
    referrer: referrer.slice(0, 500),
    source: sourceOf(referrer),
    device: deviceKind(),
    session_id: sessionId(),
  }).then(() => undefined, () => undefined);
}

export type AnalyticsSummary = {
  visitorsToday: number;
  visitorsWeek: number;
  visitorsMonth: number;
  viewsMonth: number;
  totalViews: number;
  topPages: { path: string; views: number }[];
  sources: { source: string; views: number }[];
  devices: { device: string; views: number }[];
};

/** أرقام الزوار لصفحة إحصائيات الموقع — null لو الجدول لسه ما اتعملش. */
export async function fetchAnalytics(): Promise<AnalyticsSummary | null> {
  const sb = getSupabase();
  if (!sb) return null;
  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
  const [rowsRes, totalRes] = await Promise.all([
    sb.from("page_views")
      .select("path,source,device,session_id,created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(10000),
    sb.from("page_views").select("id", { count: "exact", head: true }),
  ]);
  if (rowsRes.error || totalRes.error) return null;
  const rows = (rowsRes.data ?? []) as PageView[];
  const startToday = new Date(); startToday.setHours(0, 0, 0, 0);
  const weekAgo = Date.now() - 7 * 24 * 3600 * 1000;
  const visitors = (from: number) =>
    new Set(rows.filter((r) => new Date(r.created_at).getTime() >= from)
      .map((r) => r.session_id || r.created_at)).size;
  const tally = (key: (r: PageView) => string) => {
    const map = new Map<string, number>();
    for (const r of rows) map.set(key(r), (map.get(key(r)) ?? 0) + 1);
    return [...map.entries()].map(([k, views]) => ({ k, views }))
      .sort((a, b) => b.views - a.views);
  };
  return {
    visitorsToday: visitors(startToday.getTime()),
    visitorsWeek: visitors(weekAgo),
    visitorsMonth: visitors(0),
    viewsMonth: rows.length,
    totalViews: totalRes.count ?? rows.length,
    topPages: tally((r) => r.path).slice(0, 5).map(({ k, views }) => ({ path: k, views })),
    sources: tally((r) => r.source || "مباشر").slice(0, 5).map(({ k, views }) => ({ source: k, views })),
    devices: tally((r) => r.device).map(({ k, views }) => ({ device: k, views })),
  };
}
