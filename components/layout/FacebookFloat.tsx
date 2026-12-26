"use client";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { MINDIVORA_FACEBOOK } from "@/data/social";

/**
 * Floating side rail on the left, matching the Space:
 * blue فيسبوك button + green WhatsApp تواصل معانا button.
 * Visible on all public pages, hidden in the admin area.
 */
export default function FacebookFloat() {
  const pathname = usePathname();
  const { lang } = useApp();
  const ar = lang === "ar";

  if (pathname?.startsWith("/admin")) return null;

  return (
    <div dir="ltr" className="fixed left-2 top-1/2 z-50 flex -translate-y-[calc(50%+34px)] items-center sm:left-3 sm:-translate-y-[calc(50%+38px)]">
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
          className="group flex h-14 w-14 flex-col items-center justify-center gap-0.5 rounded-full bg-[#25d366] px-1 text-white shadow-lg ring-2 ring-white/80 transition-all duration-300 ease-out hover:translate-x-1.5 hover:scale-105 hover:bg-[#1ebe57] hover:shadow-[0_10px_24px_rgba(37,211,102,.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#128c7e] focus-visible:ring-offset-2 active:scale-95 sm:h-16 sm:w-16"
        >
          <svg viewBox="0 0 24 24" className="h-6 w-6 shrink-0 fill-white drop-shadow-[0_1px_1px_rgba(7,94,84,.45)] transition-transform duration-300 group-hover:scale-110 sm:h-7 sm:w-7" aria-hidden>
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z" />
          </svg>
          <span dir={ar ? "rtl" : "ltr"} className="text-center text-[9px] font-extrabold leading-[1.1] text-[#053b2c] sm:text-[10px]">
            {ar ? "تواصل معانا" : "Contact us"}
          </span>
        </a>
      </div>

    </div>
  );
}
