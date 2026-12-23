"use client";
import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/components/providers/AppProviders";
import ScrollReveal from "@/components/animations/ScrollReveal";

/** New Year offer banner at the very top of the home page. */
export function OfferBanner() {
  const { t } = useApp();
  return (
    <div className="bg-gradient-to-l from-brand-500 to-brand-600 px-4 py-3 text-center text-white">
      <p className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[15px] font-extrabold sm:text-base">
        <span>{t.offer.banner}</span>
        <Link href="/booking" className="rounded-full bg-white px-4 py-1 text-sm font-extrabold text-brand-600 shadow hover:bg-brand-50">
          {t.offer.cta}
        </Link>
      </p>
    </div>
  );
}

/** Parents' FAQ accordion. */
export function FaqSection() {
  const { t } = useApp();
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section className="bg-white py-16">
      <div className="mx-auto max-w-3xl px-6">
        <h2 className="mb-3 text-center text-3xl font-extrabold text-navy-900"><span className="swoosh">{t.faq.title}</span></h2>
        <p className="mb-10 text-center text-navy-700/80">{t.faq.sub}</p>
        <div className="space-y-3">
          {t.faq.items.map(([q, a], i) => (
            <ScrollReveal key={q} delay={i * 0.05}>
              <div className="overflow-hidden rounded-2xl bg-[#f4f9ff] ring-1 ring-navy-100/60">
                <button
                  type="button"
                  onClick={() => setOpen(open === i ? null : i)}
                  aria-expanded={open === i}
                  className="flex w-full items-center justify-between gap-3 px-5 py-4 text-start text-[17px] font-extrabold text-navy-900"
                >
                  <span>{q}</span>
                  <span className={`shrink-0 text-brand-500 transition-transform ${open === i ? "rotate-45" : ""}`}>+</span>
                </button>
                {open === i && <p className="px-5 pb-5 leading-relaxed text-navy-700/90">{a}</p>}
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
