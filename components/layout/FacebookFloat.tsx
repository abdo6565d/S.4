"use client";
import { usePathname } from "next/navigation";
import { useApp } from "@/components/providers/AppProviders";
import { MINDFORGE_FACEBOOK } from "@/data/social";

/**
 * Floating side button linking to the MindForge Facebook page.
 * Visible on all public pages, hidden in the admin area.
 * Compact icon-only circle on mobile so it never covers content;
 * full labelled pill from the `sm` breakpoint up.
 */
export default function FacebookFloat() {
  const pathname = usePathname();
  const { t } = useApp();

  if (pathname?.startsWith("/admin")) return null;

  return (
    <a
      href={MINDFORGE_FACEBOOK}
      target="_blank"
      rel="noreferrer"
      aria-label={t.footer.messageFacebook}
      title={t.footer.messageFacebook}
      className="group fixed bottom-5 start-4 z-50 flex h-12 w-12 items-center justify-center gap-2.5 rounded-full border-2 border-brand-500 bg-navy-800 text-white shadow-glow transition hover:bg-navy-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400 focus-visible:ring-offset-2 sm:h-auto sm:w-auto sm:py-2.5 sm:pe-5 sm:ps-2.5"
    >
      <span
        aria-hidden
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1877f2] transition group-hover:scale-105"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden>
          <path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.9.3-1.5 1.6-1.5h1.3V4.9c-.3 0-1.1-.1-2-.1-2 0-3.4 1.2-3.4 3.5V11H8.5v3H11v7h2.5Z" />
        </svg>
      </span>
      <span className="hidden whitespace-nowrap text-sm font-extrabold sm:inline">
        {t.footer.messageFacebook}
      </span>
    </a>
  );
}
