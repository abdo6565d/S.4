"use client";
/** بورتال الطلاب — كل تعامل مع جداول البورتال في Supabase. */
import { getSupabase } from "./client";

export interface Profile {
  id: string; user_id: string | null; email: string;
  role: "admin" | "student"; name: string;
  parent_name: string; parent_phone: string;
  show_payment: boolean; show_attendance: boolean; show_progress: boolean;
  created_at: string;
}
export interface PortalGroup {
  id: string; name: string; course: string; level: string;
  days: string; session_time: string; session_link: string; created_at: string;
}
export interface Enrollment {
  id: string; student_id: string; group_id: string;
  payment_status: "full" | "partial";
  amount_paid: number; amount_total: number; show_payment: boolean;
  created_at: string;
  portal_groups?: PortalGroup | null;
  profiles?: { name: string; email: string } | null;
}
export interface AttendanceRow {
  id: string; enrollment_id: string; student_id: string;
  session_date: string; present: boolean; created_at: string;
}
export interface PortalMessage {
  id: string; student_id: string; body: string; is_read: boolean; created_at: string;
  profiles?: { name: string; email: string } | null;
}

function sb() {
  const c = getSupabase();
  if (!c) throw new Error("supabase-not-configured");
  return c;
}
async function run<T>(p: PromiseLike<{ data: T | null; error: unknown }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw error;
  return data as T;
}

/* ---------- الطالب ---------- */
export async function portalSignIn(email: string, password: string) {
  const { error } = await sb().auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  await sb().rpc("claim_profile");
}
export async function portalSignOut() { await getSupabase()?.auth.signOut(); }
export async function hasPortalSession(): Promise<boolean> {
  const c = getSupabase(); if (!c) return false;
  const { data } = await c.auth.getSession();
  return Boolean(data.session);
}
export async function fetchMyProfile(): Promise<Profile | null> {
  await sb().rpc("claim_profile");
  const rows = await run<Profile[]>(sb().from("profiles").select("*").limit(1));
  return rows[0] ?? null;
}
export const fetchMyEnrollments = () =>
  run<Enrollment[]>(sb().from("enrollments").select("*, portal_groups(*)").order("created_at"));
export const fetchMyAttendance = () =>
  run<AttendanceRow[]>(sb().from("attendance").select("*").order("session_date", { ascending: false }));
export async function sendPortalMessage(studentId: string, body: string) {
  const { error } = await sb().from("portal_messages").insert({ student_id: studentId, body });
  if (error) throw error;
}

/* ---------- الأدمن ---------- */
export const fetchStudents = () =>
  run<Profile[]>(sb().from("profiles").select("*").eq("role", "student").order("created_at"));
export const fetchGroups = () =>
  run<PortalGroup[]>(sb().from("portal_groups").select("*").order("created_at"));
export const fetchAllEnrollments = () =>
  run<Enrollment[]>(sb().from("enrollments")
    .select("*, portal_groups(*), profiles(name,email)").order("created_at"));
export const fetchAllAttendance = () =>
  run<AttendanceRow[]>(sb().from("attendance").select("*")
    .order("session_date", { ascending: false }).limit(200));
export const fetchMessages = () =>
  run<PortalMessage[]>(sb().from("portal_messages")
    .select("*, profiles(name,email)").order("created_at", { ascending: false }));

export async function createStudentProfile(input: {
  email: string; name: string; parent_name: string; parent_phone: string;
}) {
  const { error } = await sb().from("profiles").insert({
    ...input, email: input.email.trim().toLowerCase(), role: "student",
  });
  if (error) throw error;
}

/**
 * إنشاء حساب طالب كامل من الأدمن (إيميل + باسورد + بروفايل + اشتراك اختياري)
 * عن طريق Edge Function اسمها create-student على Supabase، لأن إنشاء
 * الحسابات محتاج مفتاح service_role اللي ممنوع يبقى في الموقع.
 * الدالة بتتحقق إن اللي بيندهها أدمن وبتنشئ الحساب مؤكدًا على طول.
 * خطوات نشرها مرة واحدة في supabase/PORTAL-README-AR.md.
 */
export async function createStudentAccount(input: {
  email: string; password: string; name: string;
  parent_name: string; parent_phone: string;
  group_id: string; payment_status: "full" | "partial";
  amount_paid: number; amount_total: number; show_payment: boolean;
}): Promise<string> {
  const { data, error } = await sb().functions.invoke("create-student", {
    body: { ...input, email: input.email.trim().toLowerCase() },
  });
  if (error) {
    // رسالة عربية من الدالة نفسها لو وصلت، أو تلميح إعداد لو مش منشورة.
    let serverMessage = "";
    let status = 0;
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        status = ctx.status;
        const payload = await ctx.clone().json().catch(() => null) as { message?: string } | null;
        serverMessage = payload?.message ?? "";
      }
    } catch { /* هنستخدم الرسالة العامة تحت */ }
    if (serverMessage) throw new Error(serverMessage);
    if (status === 404) {
      throw new Error(
        "دالة إنشاء الحسابات لسه مش منشورة على Supabase. انشرها مرة واحدة بس: " +
        "Supabase ثم Edge Functions ثم Deploy a new function، وسميها create-student " +
        "والصق كود ملف supabase/functions/create-student/index.ts. الخطوات بالتفصيل في PORTAL-README-AR.md.",
      );
    }
    throw new Error("ما قدرتش أوصل لدالة إنشاء الحسابات، اتأكد إنها منشورة باسم create-student وجرب تاني.");
  }
  return (data as { message?: string } | null)?.message
    ?? "اتعمل حساب الطالب ✅ ابعت له رابط البورتال والإيميل والباسورد.";
}
export async function updateStudentVisibility(id: string, patch: Partial<Profile>) {
  const { error } = await sb().from("profiles").update(patch).eq("id", id);
  if (error) throw error;
}
export async function deleteStudent(id: string) {
  const { error } = await sb().from("profiles").delete().eq("id", id);
  if (error) throw error;
}
export async function saveGroup(g: Partial<PortalGroup> & { name: string }) {
  const q = g.id
    ? sb().from("portal_groups").update(g).eq("id", g.id)
    : sb().from("portal_groups").insert(g);
  const { error } = await q; if (error) throw error;
}
export async function deleteGroup(id: string) {
  const { error } = await sb().from("portal_groups").delete().eq("id", id);
  if (error) throw error;
}
export async function createEnrollment(input: {
  student_id: string; group_id: string; payment_status: "full" | "partial";
  amount_paid: number; amount_total: number; show_payment: boolean;
}) {
  const { error } = await sb().from("enrollments").insert(input);
  if (error) throw error;
}
export async function updateEnrollment(id: string, patch: Partial<Enrollment>) {
  const { error } = await sb().from("enrollments").update(patch).eq("id", id);
  if (error) throw error;
}
export async function deleteEnrollment(id: string) {
  const { error } = await sb().from("enrollments").delete().eq("id", id);
  if (error) throw error;
}
export async function markAttendance(input: {
  enrollment_id: string; student_id: string; session_date: string; present: boolean;
}) {
  const { error } = await sb().from("attendance")
    .upsert(input, { onConflict: "enrollment_id,session_date" });
  if (error) throw error;
}
export async function deleteAttendance(id: string) {
  const { error } = await sb().from("attendance").delete().eq("id", id);
  if (error) throw error;
}
export async function markMessageRead(id: string) {
  const { error } = await sb().from("portal_messages").update({ is_read: true }).eq("id", id);
  if (error) throw error;
}
