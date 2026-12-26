"use client";
/** تقرير تقدم الطالب PDF — بيترسم Canvas (العربي متصل وسليم) ويتضمن صورة في PDF. */
import { asset } from "./asset";
import type { StudentReport } from "./supabase/portal";

const NAVY = "#12264a"; const ORANGE = "#f97316"; const MUTED = "#5b6b8c";
const FONT = `"Noto Kufi Arabic","Noto Sans Arabic","Segoe UI",Tahoma,sans-serif`;

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number): number {
  const words = (text || "").split(/\s+/).filter(Boolean);
  let line = ""; let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, x, cy); cy += lh; line = w; }
    else line = test;
  }
  if (line) { ctx.fillText(line, x, cy); cy += lh; }
  return cy;
}

export async function downloadReportPdf(r: StudentReport, studentName: string, teacherName: string) {
  const W = 1240, H = 1754;
  const canvas = document.createElement("canvas"); canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ffffff"; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = NAVY; ctx.fillRect(0, 0, W, 300);
  ctx.fillStyle = ORANGE; ctx.fillRect(0, 300, W, 10);
  try {
    const img = new Image(); img.src = asset("/logo/mindivora-logo.png");
    await img.decode();
    const lw = 420, lh = lw * img.height / img.width;
    ctx.drawImage(img, W - lw - 70, 60, lw, lh);
  } catch { /* اللوجو اختياري */ }
  ctx.direction = "rtl"; ctx.textAlign = "right";
  ctx.fillStyle = "#ffffff"; ctx.font = `800 54px ${FONT}`;
  ctx.fillText("تقرير تقدم شهري 📋", W - 70, 235);
  ctx.font = `700 34px ${FONT}`; ctx.fillStyle = "#ffd9b8";
  ctx.fillText(`${studentName} · ${r.course} · المستوى ${r.level_number} من ${r.total_levels} · ${r.month}`, W - 70, 285);

  let y = 400;
  const head = (t: string) => { ctx.fillStyle = ORANGE; ctx.font = `800 38px ${FONT}`; ctx.fillText(t, W - 70, y); y += 56; };
  const body = (t: string) => { ctx.fillStyle = NAVY; ctx.font = `500 32px ${FONT}`; y = wrap(ctx, t || "—", W - 70, y, W - 140, 48) + 18; };

  head("⭐ مهاراتي");
  for (const s of r.skills ?? []) {
    ctx.fillStyle = NAVY; ctx.font = `600 32px ${FONT}`;
    ctx.fillText(`${s.name}: ${"★".repeat(s.score)}${"☆".repeat(5 - s.score)}`, W - 70, y); y += 50;
  }
  y += 16;
  head("💪 نقاط قوتي"); body(r.strengths);
  head("🎯 هنشتغل على"); body(r.improve);
  head("🚀 تقدم المشروع النهائي");
  body(`${r.project_progress}%${r.project_note ? ` — ${r.project_note}` : ""}`);
  head("✅ الحضور");
  body(r.attendance_total ? `${r.attendance_present} حضور من ${r.attendance_total} سيشن` : "لسه ما فيش سيشنز مسجلة الشهر ده");
  head("💬 كلمة المدرس"); body(r.comment);
  head("⏭️ الخطوات الجاية"); body(r.next_steps);

  ctx.fillStyle = MUTED; ctx.font = `600 30px ${FONT}`;
  ctx.fillText(`مدرس الكورس: ${teacherName}`, W - 70, H - 130);
  ctx.fillStyle = ORANGE; ctx.font = `800 32px ${FONT}`;
  ctx.fillText("Mindivora — تقرير معتمد ✓", W - 70, H - 75);

  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, "image/jpeg", 0.92));
  if (!blob) return;
  const imgBytes = new Uint8Array(await blob.arrayBuffer());
  const enc = new TextEncoder(); const parts: Uint8Array[] = []; const offsets: number[] = [];
  let len = 0;
  const push = (b: Uint8Array | string) => { const bytes = typeof b === "string" ? enc.encode(b) : b; parts.push(bytes); len += bytes.length; };
  const obj = (n: number, b: string) => { offsets[n] = len; push(`${n} 0 obj\n${b}\nendobj\n`); };
  push("%PDF-1.4\n");
  obj(1, "<< /Type /Catalog /Pages 2 0 R >>");
  obj(2, "<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  const pageH = (595.28 * H / W).toFixed(2);
  obj(3, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 ${pageH}] /Resources << /XObject << /Im1 4 0 R >> >> /Contents 5 0 R >>`);
  offsets[4] = len;
  push(`4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`);
  push(imgBytes); push("\nendstream\nendobj\n");
  const content = `q 595.28 0 0 ${pageH} 0 0 cm /Im1 Do Q`;
  obj(5, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  const xref = len;
  push("xref\n0 6\n0000000000 65535 f \n");
  for (let n = 1; n <= 5; n++) push(`${String(offsets[n]).padStart(10, "0")} 00000 n \n`);
  push(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  const url = URL.createObjectURL(new Blob(parts as BlobPart[], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url; a.download = `Mindivora-Report-${r.course.replace(/\s+/g, "-")}-${r.month}.pdf`;
  a.click(); URL.revokeObjectURL(url);
}
