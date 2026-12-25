"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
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
  const [open, setOpen] = useState(false);
  const ar = lang === "ar";

  if (pathname?.startsWith("/admin")) return null;

  return (
    <div dir="ltr" className="fixed left-0 top-1/2 z-50 flex -translate-y-1/2 items-center">
      <div className="flex flex-col shadow-glow">
        <a
          href={MINDIVORA_FACEBOOK}
          target="_blank"
          rel="noreferrer"
          aria-label={ar ? "فيسبوك" : "Facebook"}
          title={ar ? "فيسبوك" : "Facebook"}
          className="group flex flex-col items-center gap-1 rounded-tr-2xl bg-[#1877f2] px-2 py-3 text-white shadow-md transition-all duration-300 ease-out hover:translate-x-1.5 hover:bg-[#1466d6] hover:shadow-[0_10px_24px_rgba(24,119,242,.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1877f2] focus-visible:ring-offset-2 active:scale-95 sm:px-3"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white transition-transform duration-300 group-hover:scale-125 group-hover:-rotate-6" aria-hidden>
            <path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5Z" />
          </svg>
          <span className="text-[11px] font-extrabold leading-none sm:text-xs">
            {ar ? "فيسبوك" : "Facebook"}
          </span>
        </a>
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-label={ar ? "تواصل معانا" : "Contact us"}
          title={ar ? "تواصل معانا" : "Contact us"}
          className="group flex flex-col items-center gap-1 rounded-br-2xl bg-brand-500 px-2 py-3 text-white shadow-md transition-all duration-300 ease-out hover:translate-x-1.5 hover:bg-brand-600 hover:shadow-[0_10px_24px_rgba(255,106,0,.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 active:scale-95 sm:px-3"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white transition-transform duration-300 group-hover:scale-125 group-hover:rotate-6" aria-hidden>
            <path d="M4 4h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2Z" />
          </svg>
          <span className="whitespace-nowrap text-[11px] font-extrabold leading-none sm:text-xs">
            {ar ? "تواصل معانا" : "Contact us"}
          </span>
        </button>
      </div>

      {open && (
        <div
          dir={ar ? "rtl" : "ltr"}
          className="ms-2 w-56 origin-left rounded-2xl border border-navy-100 bg-white p-3 shadow-card [animation:popIn_.3s_ease-out_both]"
        >
          <p className="px-1 pb-2 text-sm font-extrabold text-navy-900">
            {ar ? "تواصل معانا" : "Contact us"}
          </p>
          <div className="flex flex-col gap-1.5 text-sm font-bold">
            <a
              href={MINDIVORA_FACEBOOK}
              target="_blank"
              rel="noreferrer"
              className="rounded-xl bg-[#1877f2]/10 px-3 py-2.5 text-[#1466d6] transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#1877f2]/20 hover:shadow-md active:scale-[.98]"
            >
              {ar ? "كلمنا على فيسبوك" : "Message us on Facebook"}
            </a>
            <Link
              href="/booking?type=trial"
              onClick={() => setOpen(false)}
              className="rounded-xl bg-emerald-500/10 px-3 py-2.5 text-emerald-700 transition-all duration-200 hover:-translate-y-0.5 hover:bg-emerald-500/20 hover:shadow-md active:scale-[.98]"
            >
              {ar ? "احجز سيشن تجريبية مجانية" : "Book a free trial session"}
            </Link>
            <Link
              href="/booking"
              onClick={() => setOpen(false)}
              className="rounded-xl bg-brand-500/10 px-3 py-2.5 text-brand-600 transition-all duration-200 hover:-translate-y-0.5 hover:bg-brand-500/20 hover:shadow-md active:scale-[.98]"
            >
              {ar ? "احجز مستوى" : "Book a level"}
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
