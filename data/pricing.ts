import type { Settings } from "@/lib/types";

/** Egypt only — all prices in Egyptian pounds (EGP). */
export const PRICING = {
  sessionsPerLevel: 8,
  sessionsPerWeek: 2,
  sessionMinutes: 90,
  weeksPerLevel: 4,
  currency: "EGP",
  pricePerLevel: 1400,
  pricePerSession: 175,
} as const;

/** New Year offer: 980 EGP instead of 1,400 (30% off), until 7 January 2027.
 *  Set enabled:false to go back to the full price everywhere. */
export const HOLIDAY_OFFER = { enabled: true, pricePerLevel: 980, discountPercent: 30, endsOn: "2027-01-07" } as const;

export const DEFAULT_SETTINGS: Settings = {
  sessions_per_level: PRICING.sessionsPerLevel,
  sessions_per_week: PRICING.sessionsPerWeek,
  session_minutes: PRICING.sessionMinutes,
  price_egypt: PRICING.pricePerLevel,
  currency_egypt: PRICING.currency,
  price_per_session_egypt: PRICING.pricePerSession,
  delivery_mode: "online",
  default_group_capacity: 6,
  contact_email: "",
  contact_phone: "",
};

export function priceFor(settings?: Settings) {
  if (HOLIDAY_OFFER.enabled)
    return { amount: HOLIDAY_OFFER.pricePerLevel, currency: "EGP" };
  return { amount: settings?.price_egypt ?? PRICING.pricePerLevel, currency: "EGP" };
}
/** Language-consistent price text.
 *  Arabic UI: Arabic-Indic numerals ("٩٨٠ ج.م"). English UI: "EGP 980". */
export function formatAmount(amount: number, lang: "ar" | "en" = "en") {
  if (lang === "ar") return `${amount.toLocaleString("ar-EG")} ج.م`;
  return `EGP ${amount.toLocaleString("en-US")}`;
}
export function formatPrice(settings?: Settings, lang: "ar" | "en" = "en") {
  return formatAmount(priceFor(settings).amount, lang);
}
