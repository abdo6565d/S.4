import type { NextConfig } from "next";

/**
 * النسخة الخفيفة: static export كامل عشان تترفع على GitHub Pages مجانًا.
 * - output: "export"  → البيلد بيطلع مجلد out/ فيه HTML/CSS/JS بس، من غير سيرفر.
 * - basePath: لو الريبو اسمه مثلًا mindforge-website والموقع هيبقى على
 *   username.github.io/mindforge-website حط NEXT_PUBLIC_BASE_PATH=/mindforge-website
 *   وقت البيلد (الـ workflow بيظبطها تلقائيًا). لو دومين خاص أو ريبو
 *   username.github.io سيبها فاضية.
 * - images.unoptimized: لأن GitHub Pages ما فيهوش سيرفر تحسين صور.
 */
const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const nextConfig: NextConfig = {
  output: "export",
  trailingSlash: true,
  basePath,
  assetPrefix: basePath || undefined,
  images: { unoptimized: true },
};

export default nextConfig;
