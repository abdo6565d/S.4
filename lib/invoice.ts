"use client";
/**
 * فاتورة دفع Mindivora — بتتولد من سجل الدفعة نفسه وقت التنزيل،
 * بنفس شكل المعاينة المعتمدة (لوجو شفاف كبير، كحلي/برتقالي، RTL).
 * بتترسم على Canvas عشان العربي يطلع متصل وسليم، وبعدين تتضمن
 * كصورة جوه PDF A4 من غير أي مكتبات خارجية. من غير باسورد الطالب.
 */
import { asset } from "./asset";

export interface InvoiceData {
  paymentId: string;
  /** رقم الفاتورة التسلسلي لكل كورس من قاعدة البيانات (تحديث 8):
   *  Mindivora_Robotics_00004. غايب قبل تشغيل portal-update-8.sql
   *  فبيتستخدم الشكل القديم مؤقتًا. */
  invoiceNo?: number | null;
  /** أول كلمة من اسم الكورس (Robotics/Game/…) لقطة مع الدفعة. */
  invoiceCourse?: string | null;
  createdAt: string; // ISO — تاريخ ووقت تسجيل الدفعة
  studentName: string;
  studentEmail: string;
  groupName: string;
  course: string;
  level: string;
  /** اشتراك كورس جديد / اشتراك شهري / دفع بالسيشن */
  service: string;
  /** شهري / بالسيشن */
  paymentType: string;
  month: string; // YYYY-MM
  amountDue: number;
  amountPaid: number;
  status: "full" | "partial" | "unpaid";
  note?: string;
}

/** رقم فاتورة ثابت لكل دفعة: نفس الدفعة = نفس الرقم كل مرة.
 *  الشكل الرسمي Mindivora_Robotics_00004 من عدّاد الكورس في
 *  قاعدة البيانات، وهو نفس الرقم اللي بيتبحث بيه في الأدمن.
 *  الشكل القديم احتياطي بس لحد ما portal-update-8.sql يتشغل. */
export function invoiceNumber(d: InvoiceData): string {
  if (d.invoiceNo != null) {
    const key = (d.invoiceCourse || d.course || "").trim().split(/\s+/)[0] || "Course";
    return `Mindivora_${key}_${String(d.invoiceNo).padStart(5, "0")}`;
  }
  const year = (d.createdAt || d.month || "").slice(0, 4) || "2026";
  const tail = (d.paymentId || "").replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "000001";
  return `INV-${year}-${tail}`;
}

const NAVY = "#12264a";
const ORANGE = "#f97316";
const MUTED = "#5b6b8c";
const LINE = "#dbe4f2";
const FONT = `"Noto Kufi Arabic","Noto Sans Arabic","Segoe UI",Tahoma,sans-serif`;
const money = (n: number) => `${Number(n || 0).toLocaleString("en-US")} ج.م`;

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** نص يتصغر لوحده لو أطول من مكانه، عشان ما يطلعش بره الكارت. */
function fitText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
                 maxWidth: number, size: number, weight: number, color: string,
                 align: CanvasTextAlign = "right") {
  let s = size;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.direction = "rtl";
  do {
    ctx.font = `${weight} ${s}px ${FONT}`;
    if (ctx.measureText(text).width <= maxWidth || s <= 17) break;
    s -= 2;
  } while (s > 17);
  ctx.fillText(text, x, y);
}

async function loadLogo(): Promise<HTMLImageElement | null> {
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("logo-load-failed"));
      img.src = asset("/logo/mindivora-logo.png");
    });
    return img;
  } catch { return null; }
}

export async function renderInvoiceCanvas(d: InvoiceData): Promise<HTMLCanvasElement> {
  const W = 1240, H = 1754, PAD = 72, CW = W - PAD * 2;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "middle";

  // الخلفية
  const grad = ctx.createLinearGradient(0, 0, 0, 340);
  grad.addColorStop(0, "#f4f7fc"); grad.addColorStop(1, "#ffffff");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);

  // الشريط العلوي كحلي/برتقالي
  ctx.fillStyle = NAVY; roundRect(ctx, PAD, 36, CW * 0.55, 14, 7); ctx.fill();
  ctx.fillStyle = ORANGE; roundRect(ctx, PAD + CW * 0.55, 36, CW * 0.45, 14, 7); ctx.fill();

  // اللوجو الشفاف كبير في النص (من غير خلفية بيضاء)
  const logo = await loadLogo();
  if (logo) {
    const lw = 430, lh = lw * (logo.height / logo.width);
    ctx.drawImage(logo, (W - lw) / 2, 66, lw, lh);
  } else {
    fitText(ctx, "Mindivora", W / 2, 170, CW, 64, 900, NAVY, "center");
  }

  fitText(ctx, "فاتورة دفع", W / 2, 392, CW, 54, 900, NAVY, "center");
  ctx.save();
  ctx.direction = "ltr"; ctx.textAlign = "center"; ctx.fillStyle = ORANGE;
  ctx.font = `700 27px ${FONT}`;
  ctx.fillText("P A Y M E N T   I N V O I C E", W / 2, 444);
  ctx.restore();

  // شريط البيانات: رقم الفاتورة والتاريخ والوقت
  const when = new Date(d.createdAt);
  const dateTxt = isNaN(when.getTime()) ? d.month
    : when.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });
  const timeTxt = isNaN(when.getTime()) ? "—"
    : when.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  ctx.fillStyle = NAVY; roundRect(ctx, PAD, 478, CW, 78, 20); ctx.fill();
  const meta: [string, string][] = [
    ["رقم الفاتورة:", invoiceNumber(d)],
    ["التاريخ:", dateTxt],
    ["الوقت:", timeTxt],
  ];
  meta.forEach(([k, v], i) => {
    const x = W - PAD - 34 - i * (CW / 3);
    fitText(ctx, k, x, 518, 150, 27, 600, "#ffffff");
    const kw = ctx.measureText(k).width;
    fitText(ctx, v, x - kw - 12, 518, CW / 3 - kw - 30, 27, 800, "#ffb37a");
  });

  let y = 588;
  const card = (title: string, rows: [string, string][], extra?: () => number) => {
    const h = 78 + rows.length * 58 + (extra ? 74 : 14);
    ctx.fillStyle = "#ffffff"; roundRect(ctx, PAD, y, CW, h, 22); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.stroke();
    fitText(ctx, title, W - PAD - 34, y + 42, CW - 68, 33, 900, ORANGE);
    let ry = y + 96;
    rows.forEach(([k, v], i) => {
      if (i > 0) {
        ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.setLineDash([7, 7]);
        ctx.beginPath(); ctx.moveTo(PAD + 34, ry - 29); ctx.lineTo(W - PAD - 34, ry - 29); ctx.stroke();
        ctx.setLineDash([]);
      }
      fitText(ctx, k, W - PAD - 34, ry, 380, 27, 600, MUTED);
      fitText(ctx, v || "—", PAD + 34, ry, CW - 470, 28, 800, NAVY, "left");
      ry += 58;
    });
    if (extra) ry = extra();
    y += h + 22;
    return ry;
  };

  card("بيانات الطالب", [
    ["اسم الطالب", d.studentName],
    ["الإيميل", d.studentEmail],
    ["الجروب", d.groupName],
    ["الكورس والمستوى", [d.course, d.level].filter(Boolean).join(" — ")],
  ]);

  const remaining = Math.max(0, Number(d.amountDue || 0) - Number(d.amountPaid || 0));
  const statusTxt = d.status === "full" ? "مدفوع بالكامل ✓"
    : d.status === "partial" ? "دفع جزئي" : "لسه ما دفعش";
  const statusColor = d.status === "full" ? "#16a34a" : d.status === "partial" ? "#d97706" : "#dc2626";
  const monthTxt = d.month
    ? new Date(`${d.month}-01T00:00:00`).toLocaleDateString("ar-EG-u-nu-latn", { month: "long", year: "numeric" })
    : "—";

  card("تفاصيل الخدمة والدفع", [
    ["الخدمة", d.service],
    ["نوع الدفع", d.paymentType],
    ["شهر الاشتراك", monthTxt],
    ["إجمالي المستحق", money(d.amountDue)],
    ["المدفوع", money(d.amountPaid)],
    ["المتبقي", money(remaining)],
    ["طريقة الدفع / ملحوظة", d.note?.trim() || "—"],
  ], () => {
    const ry = y + 78 + 7 * 58 + 16;
    ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.setLineDash([7, 7]);
    ctx.beginPath(); ctx.moveTo(PAD + 34, ry - 29); ctx.lineTo(W - PAD - 34, ry - 29); ctx.stroke();
    ctx.setLineDash([]);
    fitText(ctx, "حالة الدفع", W - PAD - 34, ry, 380, 27, 600, MUTED);
    ctx.font = `800 26px ${FONT}`;
    const bw = ctx.measureText(statusTxt).width + 64;
    ctx.fillStyle = statusColor; roundRect(ctx, PAD + 34, ry - 27, bw, 54, 27); ctx.fill();
    fitText(ctx, statusTxt, PAD + 34 + bw / 2, ry + 1, bw - 20, 26, 800, "#ffffff", "center");
    return ry;
  });

  // المبلغ المدفوع
  ctx.fillStyle = "#fff4ea"; roundRect(ctx, PAD, y, CW, 92, 18); ctx.fill();
  ctx.strokeStyle = ORANGE; ctx.lineWidth = 2.5; ctx.stroke();
  fitText(ctx, "المبلغ المدفوع", W - PAD - 34, y + 47, 420, 36, 900, NAVY);
  fitText(ctx, money(d.amountPaid), PAD + 34, y + 47, 520, 38, 900, ORANGE, "left");
  y += 92 + 34;

  fitText(ctx, "شكرًا لثقتكم في Mindivora 💙🧡", W / 2, y, CW, 32, 900, NAVY, "center");
  ctx.save();
  ctx.direction = "ltr"; ctx.textAlign = "center"; ctx.fillStyle = MUTED;
  ctx.font = `600 27px ${FONT}`;
  ctx.fillText("mindivora.online  •  WhatsApp: +20 111 618 6866", W / 2, y + 52);
  ctx.restore();

  return canvas;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

const fileBase = (d: InvoiceData) =>
  `Mindivora-Invoice-${invoiceNumber(d)}-${(d.studentName || "student").replace(/[^\p{L}\p{N}]+/gu, "-")}`;

/** PDF A4 بصورة الفاتورة المرسومة — العربي سليم لأنه مرسوم مش نص خام. */
function canvasToPdf(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (jpg) => {
      if (!jpg) return reject(new Error("invoice-render-failed"));
      const img = new Uint8Array(await jpg.arrayBuffer());
      const enc = new TextEncoder();
      const parts: Uint8Array[] = [];
      const offsets: number[] = [];
      let len = 0;
      const push = (b: Uint8Array | string) => {
        const bytes = typeof b === "string" ? enc.encode(b) : b;
        parts.push(bytes); len += bytes.length;
      };
      const obj = (n: number, body: string) => {
        offsets[n] = len;
        push(`${n} 0 obj\n${body}\nendobj\n`);
      };
      push("%PDF-1.4\n");
      obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
      obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
      const pageH = (595.28 * canvas.height / canvas.width).toFixed(2);
      obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 ${pageH}] ` +
             "/Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>");
      offsets[4] = len;
      push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} ` +
           `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.length} >>\nstream\n`);
      push(img);
      push("\nendstream\nendobj\n");
      const content = `q 595.28 0 0 ${pageH} 0 0 cm /Im1 Do Q`;
      obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
      const xref = len;
      push("xref\n0 6\n0000000000 65535 f \n");
      for (let n = 1; n <= 5; n++) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
      push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
      resolve(new Blob(parts as BlobPart[], { type: "application/pdf" }));
    }, "image/jpeg", 0.92);
  });
}

export async function downloadInvoicePdf(d: InvoiceData): Promise<void> {
  const canvas = await renderInvoiceCanvas(d);
  download(await canvasToPdf(canvas), `${fileBase(d)}.pdf`);
}

export async function downloadInvoicePng(d: InvoiceData): Promise<void> {
  const canvas = await renderInvoiceCanvas(d);
  await new Promise<void>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error("invoice-render-failed"));
      download(blob, `${fileBase(d)}.png`);
      resolve();
    }, "image/png");
  });
}

/* ---------- فاتورة مرتب مدرس: Mindivora_Salary_00001 ---------- */
export interface SalaryInvoiceData {
  salaryNo?: number | null;
  createdAt: string;
  teacherName: string;
  teacherEmail: string;
  month: string; // YYYY-MM
  sessions: { date: string; group: string; course: string }[];
  rate: number;
  total: number;
}
export const salaryInvoiceId = (no?: number | null): string =>
  no == null ? "Mindivora_Salary_-----" : `Mindivora_Salary_${String(no).padStart(5, "0")}`;

export async function renderSalaryInvoiceCanvas(d: SalaryInvoiceData): Promise<HTMLCanvasElement> {
  const W = 1240, PAD = 72, CW = W - PAD * 2;
  const sessionsH = Math.max(1, d.sessions.length) * 46;
  const H = 1420 + sessionsH;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.textBaseline = "middle";
  const grad = ctx.createLinearGradient(0, 0, 0, 340);
  grad.addColorStop(0, "#f4f7fc"); grad.addColorStop(1, "#ffffff");
  ctx.fillStyle = grad; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = NAVY; roundRect(ctx, PAD, 36, CW * 0.55, 14, 7); ctx.fill();
  ctx.fillStyle = ORANGE; roundRect(ctx, PAD + CW * 0.55, 36, CW * 0.45, 14, 7); ctx.fill();
  const logo = await loadLogo();
  if (logo) {
    const lw = 430, lh = lw * (logo.height / logo.width);
    ctx.drawImage(logo, (W - lw) / 2, 66, lw, lh);
  } else {
    fitText(ctx, "Mindivora", W / 2, 170, CW, 64, 900, NAVY, "center");
  }
  fitText(ctx, "فاتورة مرتب مدرس", W / 2, 392, CW, 54, 900, NAVY, "center");
  ctx.save();
  ctx.direction = "ltr"; ctx.textAlign = "center"; ctx.fillStyle = ORANGE;
  ctx.font = `700 27px ${FONT}`;
  ctx.fillText("S A L A R Y   I N V O I C E", W / 2, 444);
  ctx.restore();

  const when = new Date(d.createdAt);
  const dateTxt = isNaN(when.getTime()) ? d.month
    : when.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" });
  const monthTxt = d.month
    ? new Date(`${d.month}-01T00:00:00`).toLocaleDateString("ar-EG-u-nu-latn", { month: "long", year: "numeric" })
    : "—";
  ctx.fillStyle = NAVY; roundRect(ctx, PAD, 478, CW, 78, 20); ctx.fill();
  const meta: [string, string][] = [
    ["رقم الفاتورة:", salaryInvoiceId(d.salaryNo)],
    ["شهر المرتب:", monthTxt],
    ["التاريخ:", dateTxt],
  ];
  meta.forEach(([k, v], i) => {
    const x = W - PAD - 34 - i * (CW / 3);
    fitText(ctx, k, x, 518, 150, 27, 600, "#ffffff");
    const kw = ctx.measureText(k).width;
    fitText(ctx, v, x - kw - 12, 518, CW / 3 - kw - 30, 27, 800, "#ffb37a");
  });

  let y = 588;
  const card = (title: string, rows: [string, string][]) => {
    const h = 78 + rows.length * 58 + 14;
    ctx.fillStyle = "#ffffff"; roundRect(ctx, PAD, y, CW, h, 22); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.stroke();
    fitText(ctx, title, W - PAD - 34, y + 42, CW - 68, 33, 900, ORANGE);
    let ry = y + 96;
    rows.forEach(([k, v], i) => {
      if (i > 0) {
        ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.setLineDash([7, 7]);
        ctx.beginPath(); ctx.moveTo(PAD + 34, ry - 29); ctx.lineTo(W - PAD - 34, ry - 29); ctx.stroke();
        ctx.setLineDash([]);
      }
      fitText(ctx, k, W - PAD - 34, ry, 380, 27, 600, MUTED);
      fitText(ctx, v || "—", PAD + 34, ry, CW - 470, 28, 800, NAVY, "left");
      ry += 58;
    });
    y += h + 22;
  };

  card("بيانات المدرس", [
    ["اسم المدرس", d.teacherName],
    ["الإيميل", d.teacherEmail],
    ["شهر المرتب", monthTxt],
  ]);
  card("حساب المرتب", [
    ["عدد السيشنز", `${d.sessions.length} سيشن`],
    ["سعر السيشن", money(d.rate)],
    ["الحساب", `${d.sessions.length} × ${money(d.rate)}`],
  ]);

  // سجل السيشنز: كل سيشن بتاريخها وجروبها
  const listH = 78 + sessionsH + 14;
  ctx.fillStyle = "#ffffff"; roundRect(ctx, PAD, y, CW, listH, 22); ctx.fill();
  ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.stroke();
  fitText(ctx, "سجل السيشنز", W - PAD - 34, y + 42, CW - 68, 33, 900, ORANGE);
  let ry = y + 92;
  if (d.sessions.length === 0) {
    fitText(ctx, "لا توجد سيشنز مسجلة في الشهر ده", W / 2, ry, CW - 68, 27, 600, MUTED, "center");
  }
  d.sessions.forEach((s, i) => {
    if (i > 0) {
      ctx.strokeStyle = LINE; ctx.lineWidth = 1.5; ctx.setLineDash([7, 7]);
      ctx.beginPath(); ctx.moveTo(PAD + 34, ry - 23); ctx.lineTo(W - PAD - 34, ry - 23); ctx.stroke();
      ctx.setLineDash([]);
    }
    fitText(ctx, `${i + 1}. ${s.date}`, W - PAD - 34, ry, 300, 26, 700, NAVY);
    fitText(ctx, [s.course, s.group].filter(Boolean).join(" — "), PAD + 34, ry, CW - 380, 26, 600, MUTED, "left");
    ry += 46;
  });
  y += listH + 22;

  ctx.fillStyle = "#fff4ea"; roundRect(ctx, PAD, y, CW, 92, 18); ctx.fill();
  ctx.strokeStyle = ORANGE; ctx.lineWidth = 2.5; ctx.stroke();
  fitText(ctx, "إجمالي المرتب", W - PAD - 34, y + 47, 420, 36, 900, NAVY);
  fitText(ctx, money(d.total), PAD + 34, y + 47, 520, 38, 900, ORANGE, "left");
  y += 92 + 34;
  fitText(ctx, "شكرًا لمجهودك مع Mindivora 💙🧡", W / 2, y, CW, 32, 900, NAVY, "center");
  ctx.save();
  ctx.direction = "ltr"; ctx.textAlign = "center"; ctx.fillStyle = MUTED;
  ctx.font = `600 27px ${FONT}`;
  ctx.fillText("mindivora.online  •  WhatsApp: +20 111 618 6866", W / 2, y + 52);
  ctx.restore();
  return canvas;
}

const salaryFileBase = (d: SalaryInvoiceData) =>
  `Mindivora-Salary-${salaryInvoiceId(d.salaryNo)}-${(d.teacherName || "teacher").replace(/[^\p{L}\p{N}]+/gu, "-")}`;

export async function downloadSalaryInvoicePdf(d: SalaryInvoiceData): Promise<void> {
  const canvas = await renderSalaryInvoiceCanvas(d);
  download(await canvasToPdf(canvas), `${salaryFileBase(d)}.pdf`);
}
export async function downloadSalaryInvoicePng(d: SalaryInvoiceData): Promise<void> {
  const canvas = await renderSalaryInvoiceCanvas(d);
  await new Promise<void>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) return reject(new Error("invoice-render-failed"));
      download(blob, `${salaryFileBase(d)}.png`);
      resolve();
    }, "image/png");
  });
}
