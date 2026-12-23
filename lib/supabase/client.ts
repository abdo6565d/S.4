"use client";
/**
 * عميل Supabase — نقطة الاتصال الوحيدة بقاعدة البيانات والتخزين.
 *
 * لو SUPABASE_URL أو SUPABASE_ANON_KEY فاضيين في config/site.config.ts
 * الدالة getSupabase بترجع null، والموقع بيكمل بالوضع الحالي بالظبط
 * (Google Sheet للحجوزات + localStorage للمشاريع). أول ما تحط القيمتين
 * المشاريع والحجوزات بتشتغل على Supabase تلقائيًا من غير أي تعديل تاني.
 *
 * المفتاح المستخدم هو anon (public) بس — آمن في الكود العام لأن
 * الحماية من قواعد RLS. مفتاح service_role ممنوع هنا نهائيًا.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { siteConfig } from "@/config/site.config";

let client: SupabaseClient | null = null;

export const isSupabaseConfigured = () =>
  siteConfig.SUPABASE_URL.trim() !== "" && siteConfig.SUPABASE_ANON_KEY.trim() !== "";

/** بيرجع عميل Supabase لو الإعدادات موجودة، أو null في وضع الاحتياطي. */
export function getSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(siteConfig.SUPABASE_URL.trim(), siteConfig.SUPABASE_ANON_KEY.trim(), {
      auth: { persistSession: true, autoRefreshToken: true },
    });
  }
  return client;
}

/* ---------------- تسجيل دخول الأدمن (إيميل + باسورد) ---------------- */

/** تسجيل دخول الأدمن بحساب اتعمل في Supabase Dashboard > Authentication > Users. */
export async function adminSignIn(email: string, password: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) throw new Error("supabase-not-configured");
  const { error } = await sb.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
}

export async function adminSignOut(): Promise<void> {
  await getSupabase()?.auth.signOut();
}

/** هل الأدمن مسجل دخوله حاليًا؟ (الجلسة بتفضل محفوظة في المتصفح) */
export async function hasAdminSession(): Promise<boolean> {
  const sb = getSupabase();
  if (!sb) return false;
  const { data } = await sb.auth.getSession();
  return Boolean(data.session);
}
