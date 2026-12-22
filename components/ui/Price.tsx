"use client";
import { useApp } from "@/components/providers/AppProviders";
import { useStore } from "@/lib/services/content";
import { formatPrice, HOLIDAY_OFFER, PRICING } from "@/data/pricing";
/** Regional price label, e.g. "1,400 EGP / level" or "100 USD / level". */
export function PriceLabel({ className = "" }: { className?: string }) {
  const { region, t, lang } = useApp();
  const { store } = useStore();
  if (HOLIDAY_OFFER.enabled && region === "egypt") {
    return (
      <span className={className} dir="ltr">
        <s className="opacity-60">{PRICING.regions.egypt.pricePerLevel.toLocaleString("en-US")}</s>{" "}
        {HOLIDAY_OFFER.egyptPricePerLevel.toLocaleString("en-US")} EGP{" "}
        <span dir="auto">{t.courses.perLevel}</span>{" "}
        <span dir="auto" className="rounded-full bg-red-600 px-2 py-0.5 text-[12px] font-extrabold text-white">
          {lang === "ar" ? `خصم إجازة ${HOLIDAY_OFFER.discountPercent}%` : `Holiday -${HOLIDAY_OFFER.discountPercent}%`}
        </span>
      </span>
    );
  }
  return <span className={className} dir="ltr">{formatPrice(region, store.settings)} <span dir="auto">{t.courses.perLevel}</span></span>;
}
export function SessionsLabel() {
  const { store } = useStore();
  const s = store.settings;
  return <>{s.sessions_per_level}</>;
}
