/**
 * طبقة الحجوزات — النسخة الخفيفة (static على GitHub Pages، من غير سيرفر).
 *
 * الفكرة: Google Sheet هو قاعدة البيانات، وGoogle Apps Script هو الـ API:
 *  - submitBooking: يبعت الحجز للسكربت، فيتسجل صف في الشيت ويتبعت
 *    إيميل نوتيفيكيشن لعبد الرحمن. ولي الأمر ما بيخرجش من الموقع خالص.
 *  - fetchBookings: صفحة الحجوزات في الأدمن تقرأ الحجوزات من الشيت
 *    بمفتاح أدمن (token) عبد الرحمن بيكتبه بنفسه وبيتخزن في متصفحه بس.
 *  - updateBookingStatus: تغيير حالة الحجز (جديد/تم التواصل/مؤكد/ملغي).
 *
 * لو GOOGLE_SHEET_ENDPOINT فاضي (وضع تجريبي قبل إنشاء الشيت):
 * الحجوزات بتتسجل في localStorage على نفس الجهاز وبتظهر في الأدمن،
 * عشان التجربة تبقى كاملة محليًا. للإطلاق الحقيقي لازم الرابط يتحط.
 */
import { siteConfig } from "@/config/site.config";
import { isSupabaseConfigured } from "@/lib/supabase/client";
import { insertBooking, fetchSupabaseBookings, updateSupabaseBookingStatus } from "@/lib/supabase/bookings";

export interface BookingData {
  studentName: string;
  parentName: string;
  phone: string;
  studentAge: number;
  courseTitle: string;
  levelTitle: string;
  bookingType: "trial" | "level";
  priceLabel: string;
  availability: { day: string; from: string; to: string }[];
  notes: string;
  timezone: string;
}

export interface BookingRecord {
  id: string;
  submittedAt: string;
  studentName: string;
  studentAge: number | string;
  course: string;
  level: string;
  parentName: string;
  phone: string;
  region: string;
  price: string;
  availability: string;
  notes: string;
  status: string;
}

const DAY_AR: Record<string, string> = {
  Saturday: "السبت", Sunday: "الأحد", Monday: "الاثنين", Tuesday: "الثلاثاء",
  Wednesday: "الأربعاء", Thursday: "الخميس", Friday: "الجمعة",
};

const LOCAL_KEY = "mindforge-light-bookings";

export const isSheetConfigured = () => siteConfig.GOOGLE_SHEET_ENDPOINT.trim() !== "";

function toRecord(d: BookingData): BookingRecord {
  return {
    id: `bk-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    submittedAt: new Date().toISOString(),
    studentName: d.studentName,
    studentAge: d.studentAge,
    course: d.courseTitle,
    level: d.bookingType === "level" ? d.levelTitle : "سيشن تجريبية مجانية",
    parentName: d.parentName,
    phone: d.phone,
    region: "مصر", // Egypt only; column kept for the existing Sheet schema
    price: d.priceLabel,
    availability: d.availability
      .map((s) => `${DAY_AR[s.day] ?? s.day} ${s.from}-${s.to}`)
      .join(" | "),
    notes: d.notes,
    status: "جديد",
  };
}

function loadLocal(): BookingRecord[] {
  try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"); } catch { return []; }
}
function saveLocal(list: BookingRecord[]) {
  localStorage.setItem(LOCAL_KEY, JSON.stringify(list));
}

/**
 * إرسال حجز جديد.
 * بيستخدم no-cors + text/plain لأن Apps Script ما بيدعمش CORS preflight؛
 * الرد بيبقى opaque فمش بنقدر نقرأ نتيجة السكربت، لكن الطلب بيوصل وبيتسجل.
 * لو الشبكة وقعت فعلًا الـ fetch بيرفض وبنرمي خطأ يظهر لولي الأمر.
 */
export async function submitBooking(d: BookingData): Promise<void> {
  const record = toRecord(d);
  if (!isSheetConfigured() && !isSupabaseConfigured()) {
    // وضع تجريبي بالكامل: مفيش شيت ولا Supabase، الحجز في المتصفح بس.
    saveLocal([record, ...loadLocal()]);
    return;
  }
  // الحجز بيروح للمكانين المتاحين: Google Sheet (وإيميل النوتيفيكيشن)
  // وSupabase (عشان يظهر في الأدمن). نجاح أي واحد فيهم كفاية،
  // ولو الاتنين وقعوا بنرمي خطأ يظهر لولي الأمر عشان يحاول تاني.
  const jobs: Promise<unknown>[] = [];
  if (isSheetConfigured()) {
    jobs.push(fetch(siteConfig.GOOGLE_SHEET_ENDPOINT.trim(), {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "submit", ...record, timezone: d.timezone }),
    }));
  }
  if (isSupabaseConfigured()) jobs.push(insertBooking(record, d.timezone));
  const results = await Promise.allSettled(jobs);
  if (results.every((r) => r.status === "rejected")) {
    throw new Error("booking-submit-failed");
  }
  markBookingCompleted(d.phone);
}

/* ---------- محاولات الحجز غير المكتملة (lead capture) ---------- */

export const INCOMPLETE_STATUS = "حجز لم يكتمل";
export const INCOMPLETE_MARKER = "⚠️ محاولة حجز لم تكتمل";
const LEAD_KEY_PREFIX = "mindivora-incomplete-lead:";
const DONE_KEY_PREFIX = "mindivora-booking-completed:";

/** تطبيع رقم مصري: أرقام عربية/مسافات/+20 كلها تبقى 01xxxxxxxxx، أو "" لو مش صالح. */
export function normalizeEgyptianPhone(raw: string): string {
  let digits = (raw || "")
    .replace(/[٠-٩]/g, (c) => String("٠١٢٣٤٥٦٧٨٩".indexOf(c)))
    .replace(/[^0-9+]/g, "");
  if (digits.startsWith("+20")) digits = "0" + digits.slice(3);
  else if (digits.startsWith("0020")) digits = "0" + digits.slice(4);
  else if (digits.startsWith("20") && digits.length === 12) digits = "0" + digits.slice(2);
  return /^01[0125]\d{8}$/.test(digits) ? digits : "";
}

const dayKey = () => new Date().toISOString().slice(0, 10);

export function markBookingCompleted(phone: string) {
  const normalized = normalizeEgyptianPhone(phone);
  if (!normalized) return;
  try { localStorage.setItem(DONE_KEY_PREFIX + normalized + ":" + dayKey(), "1"); } catch { /* ignore */ }
}

function alreadyHandled(phone: string, studentName: string): boolean {
  try {
    // منع التكرار لمدة 30 دقيقة بس لنفس الرقم والطالب (مش اليوم كله):
    // كده التجربة التانية أو محاولة جديدة بعد شوية بتتبعت عادي،
    // وطالب تاني بنفس رقم ولي الأمر بيتبعت برضه.
    const last = Number(localStorage.getItem(LEAD_KEY_PREFIX + phone + ":" + studentName.trim().toLowerCase()) || 0);
    if (last && Date.now() - last < 30 * 60_000) return true;
    return Boolean(localStorage.getItem(DONE_KEY_PREFIX + phone + ":" + dayKey()));
  } catch { return false; }
}

/**
 * إرسال محاولة حجز لم تكتمل: إيميل لعبد الرحمن برقم التليفون عشان يكلمهم،
 * وصف في الشيت وSupabase بحالة «حجز لم يكتمل» يظهر في الأدمن.
 * مرة واحدة بس لكل رقم في اليوم، ومش بيتبعت لو الحجز اكتمل.
 */
export function submitIncompleteLead(d: BookingData): boolean {
  const phone = normalizeEgyptianPhone(d.phone);
  if (!phone || d.studentName.trim().length < 2 || d.parentName.trim().length < 2) return false;
  if (alreadyHandled(phone, d.studentName)) return false;
  try { localStorage.setItem(LEAD_KEY_PREFIX + phone + ":" + d.studentName.trim().toLowerCase(), String(Date.now())); } catch { /* ignore */ }

  const record: BookingRecord = {
    ...toRecord({ ...d, phone }),
    id: `lead-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    level: `${INCOMPLETE_MARKER} — ${d.bookingType === "trial" ? "سيشن تجريبية مجانية" : d.levelTitle || "حجز مستوى"}`,
    notes: `${INCOMPLETE_MARKER}: الزائر بدأ الحجز وكتب بياناته لكن ما كملش. كلمه على ${phone}.` +
      (d.notes ? ` ملاحظاته: ${d.notes}` : ""),
    status: INCOMPLETE_STATUS,
  };

  if (!isSheetConfigured() && !isSupabaseConfigured()) {
    saveLocal([record, ...loadLocal()]);
    return true;
  }
  if (isSheetConfigured()) {
    // نفس خط الحجوزات عشان الإيميل يوصل؛ type/status/notes بيخلوا
    // المحاولة واضحة في الإيميل والشيت حتى قبل تحديث كود Apps Script.
    void fetch(siteConfig.GOOGLE_SHEET_ENDPOINT.trim(), {
      method: "POST",
      mode: "no-cors",
      keepalive: true,
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "submit",
        type: "incomplete-lead",
        subject: `⚠️ محاولة حجز لم تكتمل في Mindivora — كلمهم على ${phone}`,
        ...record,
        timezone: d.timezone,
      }),
    }).catch(() => undefined);
  }
  if (isSupabaseConfigured()) {
    // محاولتين بنفس الـid: الأولى بالحالة الجديدة «حجز لم يكتمل» (بعد تشغيل
    // ملف SQL الاختياري)، والتانية بالحالة «جديد» + علامة في الملاحظات
    // (تشتغل فورًا من غير أي خطوة). اللي تنجح الأول تكسب، والتانية بتترفض
    // لتكرار الـid أو قيد الحالة، فمفيش صف مكرر.
    const row = (status: string) => ({
      id: record.id,
      submitted_at: record.submittedAt,
      student_name: record.studentName,
      student_age: Number(record.studentAge) || 0,
      course: record.course,
      level: record.level,
      parent_name: record.parentName,
      phone: record.phone,
      region: record.region,
      price: record.price,
      availability: record.availability,
      notes: record.notes,
      timezone: d.timezone,
      status,
    });
    // بالتتابع مش بالتوازي: نجرب الحالة الجديدة الأول، ولو اترفضت
    // (قيد الحالة/RLS قبل ملف SQL الاختياري) نجرب «جديد» + العلامة.
    void (async () => {
      for (const status of [INCOMPLETE_STATUS, "جديد"]) {
        try {
          const res = await fetch(`${siteConfig.SUPABASE_URL.trim()}/rest/v1/bookings`, {
            method: "POST",
            keepalive: true,
            headers: {
              "Content-Type": "application/json",
              apikey: siteConfig.SUPABASE_ANON_KEY.trim(),
              Authorization: `Bearer ${siteConfig.SUPABASE_ANON_KEY.trim()}`,
              Prefer: "return=minimal",
            },
            body: JSON.stringify(row(status)),
          });
          if (res.ok) break;
        } catch { /* نجرب الحالة اللي بعدها */ }
      }
    })();
  }
  return true;
}

/**
 * قراءة الحجوزات لصفحة الأدمن.
 * Apps Script ما بيبعتش CORS headers، فبنقرأ بـ JSONP (وسم script + callback)
 * والمفتاح بيتبعت مع الطلب والسكربت بيتحقق منه قبل ما يرجع أي بيانات.
 */
export function fetchBookings(token: string): Promise<BookingRecord[]> {
  if (!isSheetConfigured()) return Promise.resolve(loadLocal());
  return new Promise((resolve, reject) => {
    const cb = `mfBookings_${Date.now()}`;
    const script = document.createElement("script");
    const timer = setTimeout(() => { cleanup(); reject(new Error("timeout")); }, 20000);
    const cleanup = () => {
      clearTimeout(timer);
      delete (window as unknown as Record<string, unknown>)[cb];
      script.remove();
    };
    (window as unknown as Record<string, unknown>)[cb] = (data: { ok: boolean; bookings?: BookingRecord[]; error?: string }) => {
      cleanup();
      if (data.ok && data.bookings) resolve(data.bookings);
      else reject(new Error(data.error || "unauthorized"));
    };
    script.onerror = () => { cleanup(); reject(new Error("network")); };
    const sep = siteConfig.GOOGLE_SHEET_ENDPOINT.includes("?") ? "&" : "?";
    script.src = `${siteConfig.GOOGLE_SHEET_ENDPOINT.trim()}${sep}action=list&token=${encodeURIComponent(token)}&callback=${cb}`;
    document.body.appendChild(script);
  });
}

/** قراءة الحجوزات من Supabase (للأدمن المسجل دخوله بالإيميل والباسورد). */
export async function fetchBookingsFromSupabase(): Promise<BookingRecord[]> {
  return fetchSupabaseBookings();
}

/** تحديث حالة حجز (جديد / تم التواصل / مؤكد / ملغي). */
export async function updateBookingStatus(id: string, status: string, token: string): Promise<void> {
  if (!isSheetConfigured() && !isSupabaseConfigured()) {
    saveLocal(loadLocal().map((b) => (b.id === id ? { ...b, status } : b)));
    return;
  }
  // بنحدّث المكانين عشان الشيت وSupabase يفضلوا متفقين على الحالة.
  const jobs: Promise<unknown>[] = [];
  if (isSupabaseConfigured()) jobs.push(updateSupabaseBookingStatus(id, status));
  if (isSheetConfigured() && token) {
    jobs.push(fetch(siteConfig.GOOGLE_SHEET_ENDPOINT.trim(), {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ action: "updateStatus", id, status, token }),
    }));
  }
  await Promise.allSettled(jobs);
}
