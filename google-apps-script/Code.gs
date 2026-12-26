/**
 * Mindivora — حجوزات الموقع: تسجيل في Google Sheet + إيميل نوتيفيكيشن
 * =====================================================================
 * ده الـ "backend" الخفيف بتاع الموقع: بيستقبل الحجز من الفورم،
 * يسجله صف في الشيت، يبعت إيميل نوتيفيكيشن، ويرجع الحجوزات
 * لصفحة الأدمن لما تطلبها بالمفتاح الصح.
 *
 * الإعداد (مرة واحدة بس):
 *  1) اعمل Google Sheet جديد وسميه مثلًا "Mindivora Bookings".
 *  2) من الشيت: Extensions ← Apps Script، امسح أي كود والصق الكود ده كله.
 *  3) عدّل السطرين اللي تحت: NOTIFICATION_EMAIL (إيميلك) و ADMIN_TOKEN
 *     (مفتاح سري طويل من اختيارك — ده اللي هتكتبه في صفحة الحجوزات).
 *  4) Deploy ← New deployment ← النوع Web app.
 *     Execute as: Me   |   Who has access: Anyone   ← مهمة جدًا.
 *  5) وافق على الصلاحيات (الشيت + إرسال الإيميل)، وانسخ رابط الـ Web app
 *     (شكله https://script.google.com/macros/s/AKfyc.../exec).
 *  6) الصق الرابط في config/site.config.ts عند GOOGLE_SHEET_ENDPOINT
 *     واعمل push للموقع.
 *
 * لو عدّلت الكود بعد النشر: Deploy ← Manage deployments ← تعديل ←
 * New version، عشان التعديل يشتغل على نفس الرابط.
 *
 * أمان: أي حد يقدر يبعت حجز (ده المطلوب)، لكن قراءة الحجوزات وتغيير
 * حالتها محتاجين ADMIN_TOKEN، والمفتاح موجود هنا بس مش في كود الموقع.
 */

// ⬇️⬇️ عدّل السطرين دول بس ⬇️⬇️
var NOTIFICATION_EMAIL = "CHANGE_ME@example.com"; // إيميل النوتيفيكيشن
var ADMIN_TOKEN = "CHANGE_ME_LONG_SECRET";        // مفتاح صفحة الحجوزات
// ⬆️⬆️ عدّل السطرين دول بس ⬆️⬆️

var SHEET_NAME = "Bookings";
var HEADERS = [
  "id", "التاريخ والوقت", "اسم الطالب", "السن", "الكورس", "المستوى / النوع",
  "اسم ولي الأمر", "رقم التليفون", "المنطقة", "السعر",
  "المواعيد المناسبة", "ملاحظات", "الحالة", "المنطقة الزمنية",
];

/** استقبال حجز جديد أو تحديث حالة حجز. */
function doPost(e) {
  try {
    var data = JSON.parse(e.postData.contents);
    if (data.action === "updateStatus") return updateStatus_(data);
    return submitBooking_(data);
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function submitBooking_(d) {
  var sheet = getOrCreateSheet_();
  sheet.appendRow([
    d.id || Utilities.getUuid(),
    new Date(),
    d.studentName || "",
    d.studentAge || "",
    d.course || "",
    d.level || "",
    d.parentName || "",
    "'" + (d.phone || ""), // علامة ' عشان الرقم ما يتحولش لصيغة علمية
    d.region || "",
    d.price || "",
    d.availability || "",
    d.notes || "",
    d.type === "incomplete-lead" ? "حجز لم يكتمل" : "جديد",
    d.timezone || "",
  ]);
  sendNotification_(d);
  return json_({ ok: true });
}

function sendNotification_(d) {
  if (!NOTIFICATION_EMAIL || NOTIFICATION_EMAIL.indexOf("CHANGE_ME") === 0) return;
  var incomplete = d.type === "incomplete-lead";
  var subject = incomplete
    ? "⚠️ محاولة حجز لم تكتمل في Mindivora — كلمهم على " + (d.phone || "")
    : "🔔 حجز جديد في Mindivora: " + (d.studentName || "") + " — " + (d.course || "");
  var body = [
    incomplete
      ? "في زائر بدأ الحجز وكتب بياناته لكن ما كملش. كلمه على رقم التليفون اللي تحت:"
      : "وصل حجز جديد من الموقع:",
    "",
    "اسم الطالب: " + (d.studentName || "-") + " (" + (d.studentAge || "-") + " سنة)",
    "الكورس: " + (d.course || "-") + " — " + (d.level || "-"),
    "اسم ولي الأمر: " + (d.parentName || "-"),
    "رقم التليفون: " + (d.phone || "-"),
    "المنطقة: " + (d.region || "-") + " | السعر: " + (d.price || "-"),
    "المواعيد المناسبة: " + (d.availability || "-"),
    d.notes ? "ملاحظات: " + d.notes : "",
    "",
    "ادخل صفحة الحجوزات في الموقع عشان تراجعه وتفرزه.",
  ].join("\n");
  MailApp.sendEmail(NOTIFICATION_EMAIL, subject, body);
}

function updateStatus_(d) {
  if (d.token !== ADMIN_TOKEN) return json_({ ok: false, error: "unauthorized" });
  var sheet = getOrCreateSheet_();
  var ids = sheet.getRange(2, 1, Math.max(sheet.getLastRow() - 1, 1), 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(d.id)) {
      sheet.getRange(i + 2, 13).setValue(d.status); // عمود الحالة
      return json_({ ok: true });
    }
  }
  return json_({ ok: false, error: "not found" });
}

/**
 * قراءة الحجوزات لصفحة الأدمن (JSONP عشان CORS).
 * من غير المفتاح الصح ما بيرجعش أي بيانات.
 */
function doGet(e) {
  var params = (e && e.parameter) || {};
  var callback = params.callback;
  var result;
  if (params.action === "list") {
    if (params.token !== ADMIN_TOKEN) {
      result = { ok: false, error: "unauthorized" };
    } else {
      result = { ok: true, bookings: readBookings_() };
    }
  } else {
    result = { ok: true, service: "Mindivora bookings" };
  }
  var text = JSON.stringify(result);
  if (callback) {
    return ContentService
      .createTextOutput(callback + "(" + text + ");")
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return json_(result);
}

function readBookings_() {
  var sheet = getOrCreateSheet_();
  var last = sheet.getLastRow();
  if (last < 2) return [];
  var rows = sheet.getRange(2, 1, last - 1, HEADERS.length).getValues();
  return rows.map(function (r) {
    return {
      id: String(r[0]),
      submittedAt: r[1] instanceof Date ? r[1].toISOString() : String(r[1]),
      studentName: r[2], studentAge: r[3], course: r[4], level: r[5],
      parentName: r[6], phone: String(r[7]).replace(/^'/, ""), region: r[8],
      price: r[9], availability: r[10], notes: r[11], status: r[12] || "جديد",
    };
  }).reverse(); // الأحدث الأول
}

function getOrCreateSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
