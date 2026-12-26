"use client";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { MINDIVORA_FACEBOOK } from "@/data/social";

/**
 * Floating side rail on the left, matching the Space:
 * blue فيسبوك button + orange تواصل معانا button opening a small
 * contact card (Facebook, free trial, level booking).
 * Visible on all public pages, hidden in the admin area.
 */
export default function FacebookFloat() {
  const pathname = usePathname();
  const { lang } = useApp();
  const ar = lang === "ar";

  if (pathname?.startsWith("/admin")) return null;

  return (
    <div dir="ltr" className="fixed left-2 top-1/2 z-50 flex -translate-y-1/2 items-center sm:left-3">
      <div className="flex flex-col items-center gap-3">
        <a
          href={MINDIVORA_FACEBOOK}
          target="_blank"
          rel="noreferrer"
          aria-label={ar ? "فيسبوك" : "Facebook"}
          title={ar ? "فيسبوك" : "Facebook"}
          className="group flex h-14 w-14 items-center justify-center rounded-full bg-[#1877f2] text-white shadow-lg ring-2 ring-white/80 transition-all duration-300 ease-out hover:translate-x-1.5 hover:scale-105 hover:bg-[#1466d6] hover:shadow-[0_10px_24px_rgba(24,119,242,.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877f2] focus-visible:ring-offset-2 active:scale-95 sm:h-16 sm:w-16"
        >
          <svg viewBox="0 0 24 24" className="h-7 w-7 fill-white transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6 sm:h-8 sm:w-8" aria-hidden>
            <path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5Z" />
          </svg>
        </a>
        <a
          href="https://wa.me/201116186866?text=%D8%A3%D9%87%D9%84%D9%8B%D8%A7%D8%8C%20%D8%B9%D8%A7%D9%8A%D8%B2%20%D8%A3%D8%B3%D8%AA%D9%81%D8%B3%D8%B1%20%D8%B9%D9%86%20%D9%83%D9%88%D8%B1%D8%B3%D8%A7%D8%AA%20Mindivora"
          target="_blank"
          rel="noreferrer"
          aria-label={ar ? "تواصل معانا على واتساب" : "Contact us on WhatsApp"}
          title={ar ? "تواصل معانا على واتساب" : "Contact us on WhatsApp"}
          className="group flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full bg-brand-500 px-1 text-white shadow-lg ring-2 ring-white/80 transition-all duration-300 ease-out hover:translate-x-1.5 hover:scale-105 hover:bg-brand-600 hover:shadow-[0_10px_24px_rgba(255,106,0,.5)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 active:scale-95 sm:h-16 sm:w-16"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 fill-white transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6 sm:h-6 sm:w-6" aria-hidden>
            <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2Z" />
          </svg>
          <span dir={ar ? "rtl" : "ltr"} className="text-center text-[9px] font-extrabold leading-[1.1] sm:text-[10px]">
            {ar ? "تواصل معانا" : "Contact us"}
          </span>
        </a>
      </div>

    </div>
  );
}
