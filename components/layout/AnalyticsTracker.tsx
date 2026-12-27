"use client";
/** بيسجل زيارة كل صفحة عامة في Supabase (الأدمن والبورتال مستثنيين). */
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { trackPageView } from "@/lib/supabase/analytics";

export default function AnalyticsTracker() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname) trackPageView(pathname);
  }, [pathname]);
  return null;
}
