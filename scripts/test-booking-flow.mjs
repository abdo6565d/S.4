/**
 * اختبار محلي لتدفق الحجز من غير Google حقيقي:
 * mock server بيحاكي Apps Script (تسجيل + إيميل نوتيفيكيشن + قراءة بالمفتاح)
 * ونتأكد إن: الحجز بيتسجل، النوتيفيكيشن بتتبعت، القراءة من غير مفتاح مرفوضة،
 * القراءة بالمفتاح شغالة JSONP، وتغيير الحالة بيتحفظ.
 * التشغيل: node scripts/test-booking-flow.mjs
 */
import http from "node:http";

const TOKEN = "test-secret";
let rows = [];
let emails = [];

const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x");
  if (req.method === "POST") {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const d = JSON.parse(body);
      if (d.action === "updateStatus") {
        if (d.token !== TOKEN) return res.end(JSON.stringify({ ok: false, error: "unauthorized" }));
        rows = rows.map((r) => (r.id === d.id ? { ...r, status: d.status } : r));
        return res.end(JSON.stringify({ ok: true }));
      }
      rows.push({ ...d, status: "جديد" });
      emails.push({ to: "owner@example.com", subject: `🔔 حجز جديد: ${d.studentName} — ${d.course}` });
      res.end(JSON.stringify({ ok: true }));
    });
  } else if (url.searchParams.get("action") === "list") {
    const cb = url.searchParams.get("callback");
    const result = url.searchParams.get("token") !== TOKEN
      ? { ok: false, error: "unauthorized" }
      : { ok: true, bookings: [...rows].reverse() };
    res.setHeader("Content-Type", "application/javascript");
    res.end(cb ? `${cb}(${JSON.stringify(result)});` : JSON.stringify(result));
  } else res.end(JSON.stringify({ ok: true }));
});

await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/exec`;
const assert = (cond, msg) => { if (!cond) { console.error("FAIL:", msg); process.exit(1); } console.log("PASS:", msg); };

// 1) إرسال حجز زي ما الفورم بيبعت بالظبط
const booking = {
  action: "submit", id: "bk-test-1", submittedAt: new Date().toISOString(),
  studentName: "يوسف أحمد", studentAge: 11, course: "Robotics", level: "سيشن تجريبية مجانية",
  parentName: "سارة أحمد", phone: "01001234567", region: "مصر",
  price: "مجاني (سيشن تجريبية)", availability: "السبت 16:00-18:00 | الاثنين 16:00-18:00",
  notes: "", timezone: "Africa/Cairo",
};
await fetch(base, { method: "POST", headers: { "Content-Type": "text/plain;charset=utf-8" }, body: JSON.stringify(booking) });
assert(rows.length === 1 && rows[0].studentName === "يوسف أحمد", "الحجز اتسجل في الشيت (mock)");
assert(emails.length === 1 && emails[0].subject.includes("يوسف أحمد"), "إيميل النوتيفيكيشن اتبعت");

// 2) قراءة من غير مفتاح / بمفتاح غلط = مرفوضة
const noKey = await (await fetch(`${base}?action=list&callback=cb`)).text();
assert(noKey.includes("unauthorized") && !noKey.includes("يوسف"), "القراءة من غير مفتاح مرفوضة ومفيش بيانات بتتسرب");

// 3) قراءة بالمفتاح الصح JSONP
const withKey = await (await fetch(`${base}?action=list&token=${TOKEN}&callback=cb`)).text();
const parsed = JSON.parse(withKey.slice(3, -2));
assert(parsed.ok && parsed.bookings[0].phone === "01001234567", "صفحة الحجوزات بتقرأ الحجز بالمفتاح الصح");

// 4) تغيير الحالة
await fetch(base, { method: "POST", headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ action: "updateStatus", id: "bk-test-1", status: "مؤكد", token: TOKEN }) });
assert(rows[0].status === "مؤكد", "تغيير حالة الحجز اتحفظ");

server.close();
console.log("\nكل اختبارات تدفق الحجز نجحت ✅");
