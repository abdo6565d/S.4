/**
 * مسارات ملفات public/ (الصور واللوجو).
 *
 * على GitHub Pages الموقع بيتنشر تحت /اسم-الريبو (basePath)، وNext مع
 * images.unoptimized ما بيضيفش الـ basePath لصور public لوحده، فالصورة
 * بتتطلب من جذر الدومين وتطلع 404. الدالة دي بتضيف الـ basePath يدويًا.
 * محليًا أو مع دومين خاص الـ basePath فاضية، فالمسار بيرجع زي ما هو.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export function asset(path: string): string {
  if (!path.startsWith("/") || !basePath || path.startsWith(`${basePath}/`)) {
    return path;
  }
  return `${basePath}${path}`;
}
