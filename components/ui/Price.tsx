"use client";
import { useApp } from "@/components/providers/AppProviders";
import { useStore } from "@/lib/services/content";
import { formatAmount, formatPrice, HOLIDAY_OFFER, PRICING } from "@/data/pricing";
/** Price label (EGP only). New Year offer: 980 prominent, 1,400 struck through;
 *  badge only where showBadge (main offer spots), not on course/level cards.
 *  Arabic UI is fully Arabic ("٩٨٠ ج.م", struck "١٬٤٠٠ ج.م", "خصم رأس السنة 30%");
 *  English UI is fully English ("EGP 980", struck "EGP 1,400", "New Year discount 30%"). */
export function PriceLabel({ className = "", showBadge = false }: { className?: string; showBadge?: boolean }) {
  const { t, lang } = useApp();
  const { store } = useStore();
  if (HOLIDAY_OFFER.enabled) {
    return (
      <span className={`inline-flex flex-wrap items-center gap-x-2 gap-y-1 ${className}`} dir={lang === "ar" ? "rtl" : "ltr"}>
        <strong>{formatAmount(HOLIDAY_OFFER.pricePerLevel, lang)}</strong>
        <span>{t.courses.perLevel}</span>
        <s className="opacity-60 decoration-2">{formatAmount(PRICING.pricePerLevel, lang)}</s>
        {!showBadge && <span className="text-[12px] font-bold text-red-600">{lang === "ar" ? "خصم" : "Sale"}</span>}
        {showBadge && (
          <span className="rounded-full bg-red-600 px-2 py-0.5 text-[12px] font-extrabold text-white">
            {lang === "ar" ? `خصم رأس السنة ${HOLIDAY_OFFER.discountPercent}% حتى 7 يناير` : `New Year discount ${HOLIDAY_OFFER.discountPercent}% until Jan 7`}
          </span>
        )}
      </span>
    );
  }
  return (
    <span className={className} dir={lang === "ar" ? "rtl" : "ltr"}>
      {formatPrice(store.settings, lang)} {t.courses.perLevel}
    </span>
  );
}
export function SessionsLabel() {
  const { store } = useStore();
  const s = store.settings;
  return <>{s.sessions_per_level}</>;
}
