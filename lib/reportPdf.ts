"use client";
/**
 * تقرير تقدم الطالب PDF — بيتصور نفس كارت «رحلة تقدمي» الحي من
 * الصفحة زي ما هو (خريطة المستويات، حلقة التقدم، XP، الشارات،
 * أشرطة المهارات، الكروت، الختم، اللوجو) ويتضمن صورة في PDF،
 * فالملف المنزل يبقى هو هو اللي الطالب شايفه على الموقع من غير
 * أي اختلاف. زرار التحميل نفسه بيستبعد من الصورة.
 */
import { toCanvas } from "html-to-image";

function canvasToPdf(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(async (jpg) => {
      if (!jpg) return reject(new Error("report-render-failed"));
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
    }, "image/jpeg", 0.94);
  });
}

/** يصور عنصر التقرير الحي نفسه وينزله PDF بنفس شكله على الموقع. */
export async function downloadReportPdf(node: HTMLElement, fileBase: string): Promise<void> {
  const canvas = await toCanvas(node, {
    pixelRatio: 2,
    backgroundColor: "#ffffff",
    cacheBust: true,
    filter: (el) => !(el instanceof HTMLElement && el.dataset.pdfHide !== undefined),
  });
  const blob = await canvasToPdf(canvas);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `${fileBase}.pdf`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
