/**
 * ============================================================
 *  إعدادات موقع Mindivora الخفيف — ده الملف الوحيد اللي تعدّل فيه
 * ============================================================
 *  GOOGLE_SHEET_ENDPOINT: رابط الـ Web App بتاع Google Apps Script
 *  اللي بيستقبل الحجوزات ويسجلها في Google Sheet ويبعتلك إيميل نوتيفيكيشن.
 *  الخطوات كاملة في README.md. لما تجهز، الصق الرابط بين علامتي التنصيص، مثال:
 *  "https://script.google.com/macros/s/AKfyc.../exec"
 *
 *  لو سيبته فاضي "" الموقع بيشتغل في وضع تجريبي: الحجز بيتسجل في
 *  متصفح الزائر بس (localStorage) وبيظهر في صفحة الحجوزات على نفس الجهاز،
 *  عشان تقدر تجرب الشكل قبل ما تعمل الشيت. للإطلاق الحقيقي لازم الرابط.
 *
 *  ملحوظة أمان: مفتاح الأدمن (ADMIN_TOKEN) مش بيتحط هنا أبدًا لأنه ملف
 *  عام أي حد يقدر يشوفه. المفتاح بيتحط في كود Apps Script بس، وانت
 *  بتكتبه بنفسك لما تفتح صفحة الحجوزات.
 */
export const siteConfig = {
  GOOGLE_SHEET_ENDPOINT: "https://script.google.com/macros/s/AKfycbxnEOWTgbHeX52uAFAc9WJyrYkOBNcyKs3SmOh96tqXRnnuVpW15ZXYExI3tGcREzdRFA/exec",

  /**
   * Supabase (النسخة المجانية) — قاعدة البيانات ورفع مشاريع الطلاب.
   * الخطوات كاملة بالعربي في supabase/README-AR.md.
   * بعد ما تعمل المشروع، الصق هنا:
   *  - SUPABASE_URL: رابط المشروع، مثال "https://abcdefgh.supabase.co"
   *  - SUPABASE_ANON_KEY: المفتاح اللي اسمه anon / public.
   * المفتاح ده آمن إنه يظهر في كود الموقع العام، لأن الحماية الحقيقية
   * من قواعد RLS في قاعدة البيانات (supabase/schema.sql).
   * ⚠️ أوعى تحط هنا مفتاح service_role أبدًا — ده مفتاح سري كامل الصلاحيات.
   * طول ما القيمتين فاضيين "" الموقع بيشتغل زي دلوقتي بالظبط:
   * الحجوزات على Google Sheet، والمشاريع في متصفحك بس (localStorage).
   */
  SUPABASE_URL: "https://srqxrzgvryuclrhbvzxj.supabase.co",
  SUPABASE_ANON_KEY: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNycXhyemd2cnl1Y2xyaGJ2enhqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwMzM4ODMsImV4cCI6MjExMzYwOTg4M30.YBih1v92ChZoQicqt17B1N_gVMKGsQYt1K5P7nGEB-4",
} as const;
