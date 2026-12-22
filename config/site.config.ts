/**
 * ============================================================
 *  إعدادات موقع MindForge الخفيف — ده الملف الوحيد اللي تعدّل فيه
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
} as const;
