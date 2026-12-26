"use client";
/** بورتال الطلاب — كل تعامل مع جداول البورتال في Supabase. */
import { getSupabase } from "./client";

export interface Profile {
  id: string; user_id: string | null; email: string;
  role: "admin" | "student" | "teacher"; name: string;
  /** صفة مدرس إضافية (تحديث 5): الحساب يقدر يبقى أدمن/طالب ومدرس معًا. */
  is_teacher?: boolean;
  /** سعر سيشن المدرس بالجنيه (تحديث 9) — لحساب المرتب. */
  teacher_rate?: number;
  parent_name: string; parent_phone: string;
  show_payment: boolean; show_attendance: boolean; show_progress: boolean;
  created_at: string;
}
export interface ScheduleSlot { day: string; time: string }
export interface PortalGroup {
  id: string; name: string; course: string; level: string;
  days: string; session_time: string; session_link: string; created_at: string;
  schedule?: ScheduleSlot[] | null;
  teacher_id?: string | null;
}
export interface Payment {
  id: string; enrollment_id: string; student_id: string; month: string;
  amount_due: number; amount_paid: number;
  status: "full" | "partial" | "unpaid"; note: string; created_at: string;
  /** تحديث 7: نوع الدفع — شهري أو بالسيشن. غايب قبل تشغيل الـSQL = شهري. */
  payment_type?: "monthly" | "session";
  session_date?: string | null;
  sessions_count?: number;
  /** تحديث 8: رقم الفاتورة التسلسلي لكل كورس من قاعدة البيانات.
   *  الشكل الرسمي Mindivora_Robotics_00004. غايب قبل تشغيل
   *  portal-update-8.sql. ثابت ما بيتغيرش بالتعديل. */
  invoice_no?: number | null;
  /** أول كلمة من اسم الكورس، لقطة محفوظة مع الدفعة (Robotics/Game/…). */
  invoice_course?: string | null;
}
export const paymentTypeLabel = (p?: Payment | null): string =>
  p?.payment_type === "session" ? "بالسيشن" : "شهري";
/** أول كلمة من اسم الكورس: Game Development → Game. */
export const courseKeyOf = (course?: string | null): string =>
  (course || "").trim().split(/\s+/)[0] || "Course";
/** رقم الفاتورة بشكله الرسمي: Mindivora_Robotics_00004
 *  (الرقم بيكبر طبيعي بعد 99999، والترقيم لكل كورس لوحده). */
export function formatInvoiceId(course?: string | null, no?: number | null): string {
  return no == null ? "" : `Mindivora_${courseKeyOf(course)}_${String(no).padStart(5, "0")}`;
}
/** أرقام عربية (٤) وإنجليزية تبقى أرقام عادية — للبحث برقم الفاتورة. */
export function latinDigitsText(t: string): string {
  return (t || "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
}
const normInvoiceQuery = (q: string) =>
  latinDigitsText(q).trim().toLowerCase().replace(/[^a-z0-9]+/g, "");
/**
 * هل نص البحث بيشير لرقم فاتورة الدفعة دي؟ بيقبل أي كتابة:
 * Mindivora_Robotics_00004 أو robotics 4 أو 00004 أو ٤.
 * الرقم لوحده بيطابق الرقم في أي كورس، والشكل الكامل بيحدد الكورس.
 */
export function invoiceIdMatches(
  query: string, course?: string | null, no?: number | null,
): boolean {
  const q = normInvoiceQuery(query);
  if (!q || no == null) return false;
  const label = normInvoiceQuery(formatInvoiceId(course, no));
  if (label.includes(q)) return true;
  // كورس اسمه فيه رقم (3D): «3d 2» لازم تطابق Mindivora_3D_00002
  const bare = q.replace(/^mindivora/, "");
  const key = courseKeyOf(course).toLowerCase();
  if (bare.startsWith(key)) {
    const rest = bare.slice(key.length);
    if (/^[0-9]+$/.test(rest)) {
      return String(no) === rest.replace(/^0+(?=\d)/, "")
        || String(no).padStart(5, "0").includes(rest);
    }
  }
  const digits = q.replace(/[^0-9]/g, "");
  const letters = q.replace(/[0-9]/g, "").replace(/^mindivora/, "");
  if (!digits) return false;
  const numOk = String(no) === digits.replace(/^0+(?=\d)/, "")
    || String(no).padStart(5, "0").includes(digits);
  const courseOk = !letters || courseKeyOf(course).toLowerCase().startsWith(letters);
  return numOk && courseOk;
}
/** هل البحث شكله بحث برقم فاتورة (أرقام، أو Mindivora/كورس + رقم)؟ */
export function looksLikeInvoiceQuery(query: string): boolean {
  const q = latinDigitsText(query).trim().toLowerCase();
  return q.length > 0 && /[0-9]/.test(q)
    && /^(mindivora[\s\-_]*)?(inv|robotics|game|mobile|web|3d)?[\s\-_#]*[0-9]+$/.test(q);
}
export const WEEK_DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
export function currentMonth(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}
/** أرقام عربية (٣) وإنجليزية تبقى أرقام عادية. */
function latinDigits(t: string): string {
  return (t || "").replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
}
/** اسم اليوم بأي كتابة (الاحد/الأحد/الاربعاء…) يرجع بالكتابة الموحدة. */
export function normalizeDay(day: string): string {
  const clean = (day || "").trim().replace(/[ً-ٰٟ]/g, "")
    .replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/^و/, "").trim();
  const map: Record<string, string> = {
    "السبت": "السبت", "الاحد": "الأحد", "الاثنين": "الاثنين", "الاتنين": "الاثنين",
    "الثلاثاء": "الثلاثاء", "التلات": "الثلاثاء", "الثلاث": "الثلاثاء",
    "الاربعاء": "الأربعاء", "الاربع": "الأربعاء", "الخميس": "الخميس", "الجمعه": "الجمعة",
  };
  return map[clean] ?? (day || "").trim();
}
/**
 * أي كتابة للساعة ترجع HH:MM (24 ساعة) عشان خانة الوقت تقراها:
 * "17:00" و"5:00 مساءً" و"5 PM" و"٣" و"3" (ساعة لوحدها = بعد الضهر،
 * لأن جلسات الأكاديمية بعد الضهر). اللي ما يتفهمش يرجع فاضي.
 */
export function normalizeTime(t: string): string {
  const raw = latinDigits(t || "").trim();
  if (!raw) return "";
  const pm = /مساء|م\.|\bpm\b/i.test(raw);
  const am = /صباح|ص\.|\bam\b/i.test(raw);
  const m = /(\d{1,2})(?:[:.](\d{1,2}))?/.exec(raw);
  if (!m) return "";
  let h = Number(m[1]);
  const min = m[2] ? Number(m[2]) : 0;
  if (h > 23 || min > 59) return "";
  if (pm && h < 12) h += 12;
  else if (am && h === 12) h = 0;
  else if (!pm && !am && !m[2] && h >= 1 && h <= 11) h += 12; // "3" لوحدها = 3 العصر
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}
export function formatTime(t: string): string {
  const norm = normalizeTime(t);
  if (!norm) return t || "";
  const [hh, min] = norm.split(":");
  let h = Number(hh);
  const suffix = h >= 12 ? "مساءً" : "صباحًا";
  h = h % 12 === 0 ? 12 : h % 12;
  return `${h}:${min} ${suffix}`;
}
/** مواعيد الجروب: الجدول الجديد لو موجود، وإلا الأيام/الساعة القدام بأي كتابة. */
export function groupSchedule(g?: PortalGroup | null): ScheduleSlot[] {
  if (!g) return [];
  if (Array.isArray(g.schedule) && g.schedule.length) {
    return g.schedule
      .map((s) => ({ day: normalizeDay(s?.day ?? ""), time: normalizeTime(s?.time ?? "") }))
      .filter((s) => s.day);
  }
  if (g.days) return g.days.split(/[-،,/+]|\s+و(?=ال)/).map((d) => normalizeDay(d)).filter(Boolean)
    .map((day) => ({ day, time: normalizeTime(g.session_time || "") }));
  return [];
}
export interface Enrollment {
  id: string; student_id: string; group_id: string;
  payment_status: "full" | "partial";
  amount_paid: number; amount_total: number; show_payment: boolean;
  /** تحديث 6: اشتراك شغال ولا منتهي (خرج من الجروب). غايب قبل تشغيل الـSQL = شغال. */
  status?: "active" | "ended";
  ended_at?: string | null;
  ended_month?: string | null; // YYYY-MM
  end_reason?: string;
  created_at: string;
  portal_groups?: PortalGroup | null;
  profiles?: { name: string; email: string } | null;
}
/** حدث في سجل الطالب: دخل جروب / خرج منه / رجع له (تحديث 6). */
export interface EnrollmentEvent {
  id: string; enrollment_id: string | null; student_id: string;
  group_id: string | null; group_name: string; course: string; level: string;
  event_type: "joined" | "exited" | "rejoined";
  event_month: string; reason: string; created_at: string;
}
/** الاشتراك شغال؟ اللي خرج من الجروب (ended) ما يظهرش في القوائم النشطة. */
export const isActiveEnrollment = (e?: Enrollment | null): boolean =>
  Boolean(e && e.status !== "ended");
export interface AttendanceRow {
  id: string; enrollment_id: string; student_id: string;
  session_date: string; present: boolean; created_at: string;
  teacher_id?: string | null;
}
/** نفقة أو مرتب مدرس (تحديث 9) — منظمة بالشهر، من غير رقم تسلسلي. */
export interface Expense {
  id: string; title: string; amount: number;
  expense_date: string; category: string; note: string;
  kind: "salary" | "expense";
  teacher_id?: string | null;
  salary_month?: string | null; // YYYY-MM
  sessions_count?: number; rate?: number;
  /** رقم فاتورة المرتب التسلسلي (تحديث 9): Mindivora_Salary_00001. */
  salary_no?: number | null;
  created_at: string;
}
export interface PortalMessage {
  id: string; student_id: string; body: string; is_read: boolean; created_at: string;
  teacher_id?: string | null; group_id?: string | null;
  sender_role?: "student" | "teacher";
  /** قرأها الطالب؟ (تحديث 4 — غايب لو الـSQL لسه ما اتشغلش) */
  student_read?: boolean;
  profiles?: { name: string; email: string } | null;
}

/** أعمدة البروفايل القابلة للقراءة — login_password محمي وبييجي للأدمن بالدالة تحت بس. */
const PROFILE_COLS =
  "id,user_id,email,role,is_teacher,teacher_rate,name,parent_name,parent_phone,show_payment,show_attendance,show_progress,created_at";
const PROFILE_COLS_NO_RATE =
  "id,user_id,email,role,is_teacher,name,parent_name,parent_phone,show_payment,show_attendance,show_progress,created_at";
const PROFILE_COLS_LEGACY =
  "id,user_id,email,role,name,parent_name,parent_phone,show_payment,show_attendance,show_progress,created_at";
/** الحساب ده مدرس؟ بالصفة الجديدة (تحديث 5) أو بالدور القديم قبل تشغيل الـSQL. */
export const isTeacherProfile = (p?: Profile | null): boolean =>
  Boolean(p && (p.is_teacher === true ||
    (p.is_teacher === undefined && p.role === "teacher")));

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

/** جلب بروفايلات بفلتر، مع رجوع للأعمدة القديمة لو تحديث 5 لسه ما اتشغلش. */
type ProfileQuery = {
  eq: (col: string, val: unknown) => ProfileQuery;
  in: (col: string, vals: unknown[]) => ProfileQuery;
  order: (col: string) => PromiseLike<{ data: Profile[] | null; error: unknown }>;
  limit: (n: number) => PromiseLike<{ data: Profile[] | null; error: unknown }>;
} & PromiseLike<{ data: Profile[] | null; error: unknown }>;
async function fetchProfiles(
  apply: (q: ProfileQuery) => PromiseLike<{ data: Profile[] | null; error: unknown }>,
): Promise<Profile[]> {
  try {
    return await run<Profile[]>(
      apply(sb().from("profiles").select(PROFILE_COLS) as unknown as ProfileQuery));
  } catch (e) {
    const msg = (e as { message?: string })?.message ?? "";
    if (!/is_teacher|teacher_rate|column|schema cache/i.test(msg)) throw e;
    try {
      // تحديث 5 اتشغل وتحديث 9 لسه: نفس الأعمدة من غير سعر السيشن.
      return await run<Profile[]>(
        apply(sb().from("profiles").select(PROFILE_COLS_NO_RATE) as unknown as ProfileQuery));
    } catch {
      return run<Profile[]>(
        apply(sb().from("profiles").select(PROFILE_COLS_LEGACY) as unknown as ProfileQuery));
    }
  }
}

/* ---------- الطالب ---------- */
export async function portalSignIn(email: string, password: string) {
  // نقفل أي جلسة قديمة (مثلًا جلسة الأدمن في نفس المتصفح) قبل دخول الطالب،
  // وننضف الإيميل من المسافات والحروف الكبيرة عشان ما يترفضش على الفاضي.
  await sb().auth.signOut().catch(() => undefined);
  const { error } = await sb().auth.signInWithPassword({
    email: email.trim().toLowerCase(), password,
  });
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
  const { data: userData } = await sb().auth.getUser();
  const user = userData.user;
  if (!user) return null;
  const byId = await fetchProfiles((q) => q.eq("user_id", user.id).limit(1));
  if (byId[0]) return byId[0];
  if (user.email) {
    const byEmail = await fetchProfiles(
      (q) => q.eq("email", user.email!.toLowerCase()).limit(1));
    return byEmail[0] ?? null;
  }
  return null;
}
export const fetchMyEnrollments = () =>
  run<Enrollment[]>(sb().from("enrollments").select("*, portal_groups(*)").order("created_at"));
export const fetchMyPayments = () =>
  run<Payment[]>(sb().from("payments").select("*").order("month", { ascending: false }));
export const fetchMyAttendance = () =>
  run<AttendanceRow[]>(sb().from("attendance").select("*").order("session_date", { ascending: false }));
export async function sendPortalMessage(
  studentId: string, body: string, teacherId?: string | null, groupId?: string | null,
) {
  const { error } = await sb().from("portal_messages").insert({
    student_id: studentId, body,
    teacher_id: teacherId ?? null, group_id: groupId ?? null, sender_role: "student",
    student_read: true,
  });
  if (!error) return;
  // توافق خلفي: لو أعمدة المدرس لسه ما اتضافتش (portal-update-3.sql) الرسالة توصل بالشكل القديم.
  const msg = (error as { message?: string }).message ?? "";
  if (/teacher_id|group_id|sender_role|student_read|column|schema cache/i.test(msg)) {
    const retry = await sb().from("portal_messages").insert({
      student_id: studentId, body,
      teacher_id: teacherId ?? null, group_id: groupId ?? null, sender_role: "student",
    });
    if (!retry.error) return;
    const retryMsg = (retry.error as { message?: string }).message ?? "";
    if (/teacher_id|group_id|sender_role|column|schema cache/i.test(retryMsg)) {
      const legacy = await sb().from("portal_messages").insert({ student_id: studentId, body });
      if (!legacy.error) return;
      throw legacy.error;
    }
    throw retry.error;
  }
  throw error;
}
export const fetchMyMessages = () =>
  run<PortalMessage[]>(sb().from("portal_messages").select("*").order("created_at"));
/** أسماء مدرسين الطالب (RLS بيسمح له يشوف مدرس جروباته بس بعد تحديث 3). */
export async function fetchProfilesByIds(ids: string[]): Promise<Profile[]> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (!unique.length) return [];
  return fetchProfiles((q) => q.in("id", unique));
}

/* ---------- المدرس ---------- */
/** RLS بيقصر النتائج على جروبات المدرس وطلابه بس. */
export const fetchTeacherGroups = () =>
  run<PortalGroup[]>(sb().from("portal_groups").select("*").order("created_at"));
export const fetchTeacherEnrollments = () =>
  run<Enrollment[]>(sb().from("enrollments")
    .select("*, portal_groups(*), profiles(name,email)").order("created_at"));
export const fetchTeacherAttendance = () =>
  run<AttendanceRow[]>(sb().from("attendance").select("*")
    .order("session_date", { ascending: false }).limit(2000));
export const fetchTeacherMessages = () =>
  run<PortalMessage[]>(sb().from("portal_messages")
    .select("*, profiles!portal_messages_student_id_fkey(name,email)").order("created_at", { ascending: false }));
export async function replyAsTeacher(input: {
  student_id: string; teacher_id: string; group_id?: string | null; body: string;
}) {
  const { error } = await sb().from("portal_messages").insert({
    ...input, group_id: input.group_id ?? null, sender_role: "teacher", is_read: true,
    student_read: false, // غير مقروءة للطالب لحد ما يشوفها (تحديث 4)
  });
  if (!error) return;
  // توافق خلفي: لو عمود student_read لسه ما اتضافش (portal-update-4.sql).
  const msg = (error as { message?: string }).message ?? "";
  if (/student_read|column|schema cache/i.test(msg)) {
    const retry = await sb().from("portal_messages").insert({
      ...input, group_id: input.group_id ?? null, sender_role: "teacher", is_read: true,
    });
    if (!retry.error) return;
    throw retry.error;
  }
  throw error;
}

/* ---------- الأدمن ---------- */
export const fetchStudents = () =>
  fetchProfiles((q) => q.eq("role", "student").order("created_at"));
/** المدرسين بصفتهم (تحديث 5) مهما كان دورهم: أدمن+مدرس أو طالب+مدرس أو مدرس بس. */
export const fetchTeachers = () =>
  fetchProfiles((q) => q.eq("is_teacher", true).order("created_at"))
    .catch(() => fetchProfiles((q) => q.eq("role", "teacher").order("created_at")));
/** حسابات الأدمن (لتعيين أي حساب موجود كمدرس كمان من قسم المدرسين). */
export const fetchAdmins = () =>
  fetchProfiles((q) => q.eq("role", "admin").order("created_at"));
export const fetchGroups = () =>
  run<PortalGroup[]>(sb().from("portal_groups").select("*").order("created_at"));
export const fetchAllEnrollments = () =>
  run<Enrollment[]>(sb().from("enrollments")
    .select("*, portal_groups(*), profiles(name,email)").order("created_at"));
export const fetchAllAttendance = () =>
  run<AttendanceRow[]>(sb().from("attendance").select("*")
    .order("session_date", { ascending: false }).limit(5000));
export const fetchAllPayments = () =>
  run<Payment[]>(sb().from("payments").select("*").order("month", { ascending: false }));
/** النفقات والمرتبات (تحديث 9 — بترفض لو الـSQL لسه ما اتشغلش). */
export const fetchExpenses = () =>
  run<Expense[]>(sb().from("expenses").select("*")
    .order("expense_date", { ascending: false }));
export async function saveExpense(input: {
  id?: string; title: string; amount: number; expense_date: string;
  category?: string; note?: string; kind?: "salary" | "expense";
  teacher_id?: string | null; salary_month?: string | null;
  sessions_count?: number; rate?: number;
}) {
  const { id, ...rest } = input;
  const payload = {
    category: "عام", note: "", kind: "expense" as const,
    teacher_id: null, salary_month: null, sessions_count: 0, rate: 0, ...rest,
  };
  if (id) {
    const { error } = await sb().from("expenses").update(payload).eq("id", id);
    if (error) throw error;
    return;
  }
  if (payload.kind !== "salary") {
    const { error } = await sb().from("expenses").insert(payload);
    if (error) throw error;
    return;
  }
  // رقم فاتورة المرتب: بنحسبه هنا (أكبر رقم موجود + 1) بدل ما نسيب
  // تريجر قاعدة البيانات يستخدم salary_no_seq، لأن صلاحية الـsequence
  // مش ممنوحة للمستخدم المسجل فالحفظ كان بيترفض بـpermission denied
  // وبيظهر كأنه مش أدمن. لو الرقم اتاخد في نفس اللحظة بنعيد المحاولة.
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data, error: readError } = await sb().from("expenses")
      .select("salary_no").not("salary_no", "is", null)
      .order("salary_no", { ascending: false }).limit(1);
    if (readError) throw readError;
    const nextNo = (Number(data?.[0]?.salary_no) || 0) + 1;
    const { error } = await sb().from("expenses")
      .insert({ ...payload, salary_no: nextNo });
    if (!error) return;
    if (!/duplicate|unique/i.test(error.message)) throw error;
  }
  throw new Error("salary_no conflict, try again");
}
export async function deleteExpense(id: string) {
  const { error } = await sb().from("expenses").delete().eq("id", id);
  if (error) throw error;
}
/** سجل دخول/خروج الطلاب من الجروبات (تحديث 6 — فاضي لو الـSQL لسه ما اتشغلش). */
export const fetchEnrollmentEvents = () =>
  run<EnrollmentEvent[]>(sb().from("enrollment_events").select("*")
    .order("created_at", { ascending: false }));
export const fetchMessages = () =>
  run<PortalMessage[]>(sb().from("portal_messages")
    .select("*, profiles!portal_messages_student_id_fkey(name,email)").order("created_at", { ascending: false }));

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
/**
 * باسوردات دخول الطلاب للأدمن بس، عن طريق دالة get_student_passwords
 * (security definer وبتتحقق إن اللي بيندهها أدمن). العمود نفسه مش
 * قابل للقراءة مباشرة من أي حساب مسجل، فالطالب ما يشوفش أي باسورد.
 * بترجع خريطة: profile_id -> الباسورد (فاضي لو لسه مش متسجل).
 */
/** إنشاء حساب مدرس من الأدمن بنفس دالة create-student بعد تحديثها (role=teacher). */
export async function createTeacherAccount(input: {
  email: string; password: string; name: string; phone: string;
  /** يبقى أدمن كمان في نفس الحساب (دور مزدوج — تحديث 5). */
  make_admin?: boolean;
}): Promise<string> {
  // فحص قدرة الأول: النسخة القديمة من الدالة كانت هتعمل الحساب كطالب،
  // فنتأكد إنها محدثة قبل ما ننشئ أي حاجة.
  const ping = await sb().functions.invoke("create-student", {
    body: { ping: true, role: "teacher" },
  });
  const pingData = ping.data as { supports_teacher?: boolean; supports_dual_teacher?: boolean } | null;
  if (ping.error || !pingData?.supports_dual_teacher) {
    throw new Error(
      "دالة إنشاء الحسابات لسه بالنسخة القديمة اللي ما تعرفش المدرسين. حدّثها مرة واحدة: " +
      "Supabase ثم Edge Functions ثم create-student، واستبدل الكود بمحتوى " +
      "supabase/functions/create-student/index.ts واضغط Deploy، وبعدين جرب تاني. " +
      "وشغل كمان supabase/portal-update-5.sql في SQL Editor لو لسه ما شغلتوش.",
    );
  }
  const { data, error } = await sb().functions.invoke("create-student", {
    body: {
      role: "teacher", make_admin: input.make_admin === true,
      name: input.name, password: input.password,
      email: input.email.trim().toLowerCase(), parent_phone: input.phone,
    },
  });
  if (error) {
    let serverMessage = "";
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        const payload = await ctx.clone().json().catch(() => null) as { message?: string } | null;
        serverMessage = payload?.message ?? "";
      }
    } catch { /* رسالة عامة تحت */ }
    throw new Error(serverMessage || "ما قدرتش أنشئ حساب المدرس، جرب تاني.");
  }
  return (data as { message?: string } | null)?.message
    ?? "اتعمل حساب المدرس ✅ ابعت له رابط البورتال والإيميل والباسورد.";
}
export async function fetchStudentPasswords(): Promise<Record<string, string>> {
  const rows = await run<{ profile_id: string; login_password: string }[]>(
    sb().rpc("get_student_passwords"));
  const map: Record<string, string> = {};
  for (const r of rows ?? []) map[r.profile_id] = r.login_password ?? "";
  return map;
}
export async function updateStudentVisibility(id: string, patch: Partial<Profile>) {
  const { error } = await sb().from("profiles").update(patch).eq("id", id);
  if (error) throw error;
}
export async function updateProfile(id: string, patch: Partial<Profile>) {
  const { error } = await sb().from("profiles").update(patch).eq("id", id);
  if (error) throw error;
}
export async function deleteStudent(id: string) {
  const { error } = await sb().from("profiles").delete().eq("id", id);
  if (error) throw error;
}
/** بيقول إيه اتحفظ فعلًا لو أعمدة schedule/teacher_id لسه مش موجودة في Supabase. */
export async function saveGroup(
  g: Partial<PortalGroup> & { name: string },
): Promise<{ scheduleSaved: boolean; teacherSaved: boolean }> {
  const runSave = (payload: Partial<PortalGroup>) => g.id
    ? sb().from("portal_groups").update(payload).eq("id", g.id)
    : sb().from("portal_groups").insert(payload);
  const { error } = await runSave(g);
  if (!error) return { scheduleSaved: true, teacherSaved: true };
  const msg = (error as { message?: string }).message ?? "";
  if (!/schedule|teacher_id|schema cache|column/i.test(msg)) throw error;
  const { schedule: _s, teacher_id: _t, ...legacy } = g;
  const retry = await runSave(legacy);
  if (retry.error) throw retry.error;
  return { scheduleSaved: !g.schedule, teacherSaved: g.teacher_id === undefined };
}
export async function deleteGroup(id: string) {
  const { error } = await sb().from("portal_groups").delete().eq("id", id);
  if (error) throw error;
}
export async function createEnrollment(input: {
  student_id: string; group_id: string; payment_status: "full" | "partial";
  amount_paid: number; amount_total: number; show_payment: boolean;
}) {
  const rows = await run<{ id: string }[]>(
    sb().from("enrollments").insert(input).select("id"));
  return rows[0]?.id ?? "";
}
export async function updateEnrollment(id: string, patch: Partial<Enrollment>) {
  const { error } = await sb().from("enrollments").update(patch).eq("id", id);
  if (error) throw error;
}
export async function deleteEnrollment(id: string) {
  const { error } = await sb().from("enrollments").delete().eq("id", id);
  if (error) throw error;
}
/**
 * إخراج طالب من جروب من غير مسح: الاشتراك بيبقى منتهي بشهر وسبب،
 * والحضور والدفع بيفضلوا محفوظين، والسجل بيتكتب تلقائيًا في
 * الداتابيز (trigger في portal-update-6.sql).
 */
export async function exitEnrollment(id: string, endedMonth: string, reason: string) {
  const { error } = await sb().from("enrollments").update({
    status: "ended", ended_at: new Date().toISOString(),
    ended_month: endedMonth, end_reason: reason,
  }).eq("id", id);
  if (error) throw error;
}
/** رجوع طالب خرج قبل كده لنفس الجروب: نفس الاشتراك بيتنشط والسجل بيكمل. */
export async function reactivateEnrollment(
  id: string,
  patch: { payment_status: "full" | "partial"; amount_paid: number; amount_total: number; show_payment: boolean },
) {
  const { error } = await sb().from("enrollments").update({
    ...patch, status: "active", ended_at: null, ended_month: null, end_reason: "",
  }).eq("id", id);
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
/**
 * الطالب يعلّم رسائل مدرسه مقروءة في الداتابيز (تحديث 4) — العدّاد
 * بيبقى على الحساب نفسه فيظهر صح من أي جهاز. الدالة في Supabase
 * بتقصر التعديل على رسائل الطالب نفسه وعمود student_read بس.
 * لو الـSQL لسه ما اتشغلش هترمي خطأ والواجهة بتقع على localStorage.
 */
export async function markMyMessagesRead(): Promise<void> {
  const { error } = await sb().rpc("mark_my_messages_read");
  if (error) throw error;
}
export async function markMessageRead(id: string) {
  const { error } = await sb().from("portal_messages").update({ is_read: true }).eq("id", id);
  if (error) throw error;
}

/* ---------- الدفع الشهري ---------- */
export async function savePayment(input: {
  id?: string;
  enrollment_id: string; student_id: string; month: string;
  amount_due: number; amount_paid: number;
  status: "full" | "partial" | "unpaid"; note?: string;
  payment_type?: "monthly" | "session";
  session_date?: string | null; sessions_count?: number;
}) {
  const { id, ...rest } = input;
  const payload = {
    note: "", payment_type: "monthly" as const,
    session_date: null, sessions_count: 0, ...rest,
  };
  const save = async (body: Record<string, unknown>) => {
    if (id) return sb().from("payments").update(body).eq("id", id);
    if (payload.payment_type === "monthly") {
      // دفعة شهرية واحدة لكل اشتراك في الشهر: لو موجودة تتعدل مش تتكرر.
      const { data: existing } = await sb().from("payments").select("id")
        .eq("enrollment_id", payload.enrollment_id).eq("month", payload.month)
        .or("payment_type.eq.monthly,payment_type.is.null").limit(1);
      if (existing?.[0]?.id) {
        return sb().from("payments").update(body).eq("id", existing[0].id);
      }
    }
    return sb().from("payments").insert(body);
  };
  const { error } = await save(payload);
  if (!error) return;
  // توافق خلفي: لو أعمدة نوع الدفع لسه ما اتضافتش (portal-update-7.sql)
  // الدفع الشهري يتحفظ بالشكل القديم.
  const msg = (error as { message?: string }).message ?? "";
  if (/payment_type|session_date|sessions_count|column|schema cache/i.test(msg)
      && payload.payment_type === "monthly") {
    const { payment_type: _t, session_date: _d, sessions_count: _c, ...legacy } = payload;
    const retry = await save(legacy);
    if (!retry.error) return;
    throw retry.error;
  }
  if (/payment_type|session_date|sessions_count|column|schema cache/i.test(msg)) {
    throw new Error("الدفع بالسيشن محتاج ملف supabase/portal-update-7.sql يتشغل مرة واحدة في SQL Editor.");
  }
  throw error;
}
export async function deletePayment(id: string) {
  const { error } = await sb().from("payments").delete().eq("id", id);
  if (error) throw error;
}
/* ---------- حضور جروب كامل مرة واحدة ---------- */
export async function markAttendanceBulk(rows: {
  enrollment_id: string; student_id: string; session_date: string; present: boolean;
  teacher_id?: string | null;
}[]) {
  if (!rows.length) return;
  const { error } = await sb().from("attendance")
    .upsert(rows, { onConflict: "enrollment_id,session_date" });
  if (error) throw error;
}

/* ---------- تقارير تقدم الطلاب الشهرية (تحديث 10) ---------- */
export interface ReportSkill { name: string; score: number }
export interface StudentReport {
  id: string; student_id: string; teacher_id: string;
  group_id: string | null; enrollment_id: string | null;
  course: string; level_label: string;
  level_number: number; total_levels: number;
  month: string; skills: ReportSkill[];
  strengths: string; improve: string;
  project_progress: number; project_note: string;
  comment: string; next_steps: string;
  attendance_present: number; attendance_total: number;
  published: boolean; student_read: boolean;
  created_at: string; updated_at: string;
}
/** مهارات افتراضية لكل كورس — المدرس يقيّمها بالنجوم (1..5). */
export function defaultSkillsForCourse(course: string): ReportSkill[] {
  const c = (course || "").toLowerCase();
  const names = c.includes("robot")
    ? ["فهم الدوائر والإلكترونيات", "البرمجة", "حل المشكلات", "بناء المشروع", "الالتزام والحضور"]
    : c.includes("game")
    ? ["تصميم اللعبة", "البرمجة", "الإبداع", "حل المشكلات", "الالتزام والحضور"]
    : c.includes("mobile")
    ? ["تصميم التطبيق", "البرمجة", "تجربة المستخدم", "حل المشكلات", "الالتزام والحضور"]
    : c.includes("web")
    ? ["بناء الصفحات", "التصميم والتنسيق", "البرمجة", "حل المشكلات", "الالتزام والحضور"]
    : c.includes("3d")
    ? ["التصميم ثلاثي الأبعاد", "الدقة والمقاسات", "الإبداع", "حل المشكلات", "الالتزام والحضور"]
    : ["الفهم", "التطبيق العملي", "الإبداع", "حل المشكلات", "الالتزام والحضور"];
  return names.map((name) => ({ name, score: 3 }));
}
/** تقارير الطالب المنشورة — من كل كورس وكل مدرس بيتعامل معاه. */
export const fetchMyReports = () =>
  run<StudentReport[]>(sb().from("student_reports").select("*")
    .order("month", { ascending: false }).order("created_at", { ascending: false }));
/** تقارير المدرس اللي كتبها (RLS بيقصرها على تقاريره لطلاب جروباته). */
export const fetchTeacherReports = () =>
  run<StudentReport[]>(sb().from("student_reports").select("*")
    .order("month", { ascending: false }).order("created_at", { ascending: false }));
export async function saveReport(input: Omit<StudentReport, "id" | "created_at" | "updated_at"> & { id?: string }) {
  const { id, ...payload } = input;
  const body = { ...payload, updated_at: new Date().toISOString() };
  const { error } = id
    ? await sb().from("student_reports").update(body).eq("id", id)
    : await sb().from("student_reports").insert(body);
  if (error) {
    const msg = (error as { message?: string }).message ?? "";
    if (/student_reports|relation|schema cache/i.test(msg)) {
      throw new Error("تقارير الطلاب محتاجة ملف supabase/portal-update-10.sql يتشغل مرة واحدة في SQL Editor.");
    }
    throw error;
  }
}
export async function deleteReport(id: string) {
  const { error } = await sb().from("student_reports").delete().eq("id", id);
  if (error) throw error;
}
export async function markMyReportsRead(): Promise<void> {
  const { error } = await sb().rpc("mark_my_reports_read");
  if (error) throw error;
}
