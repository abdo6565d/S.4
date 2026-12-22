import type { Region, Settings } from "@/lib/types";

/** Fixed regional prices (no live currency conversion). Admin can edit in Settings. */
export const PRICING = {
  sessionsPerLevel: 8,
  sessionsPerWeek: 2,
  sessionMinutes: 90,
  weeksPerLevel: 4,
  regions: {
    egypt: { currency: "EGP", pricePerLevel: 1400, pricePerSession: 175, label_en: "Egypt", label_ar: "مصر" },
    gulf: { currency: "USD", pricePerLevel: 100, pricePerSession: 12.5, label_en: "Gulf & International", label_ar: "الخليج ودولي" },
  },
} as const;

/** Holiday offer shown on the site to match the reel: Egypt 980 EGP instead of 1,400 (30% off).
 *  Set enabled:false to go back to the full price everywhere. Gulf price is unchanged. */
export const HOLIDAY_OFFER = { enabled: true, egyptPricePerLevel: 980, discountPercent: 30 } as const;

export const DEFAULT_SETTINGS: Settings = {
  sessions_per_level: PRICING.sessionsPerLevel,
  sessions_per_week: PRICING.sessionsPerWeek,
  session_minutes: PRICING.sessionMinutes,
  price_egypt: PRICING.regions.egypt.pricePerLevel,
  currency_egypt: PRICING.regions.egypt.currency,
  price_per_session_egypt: PRICING.regions.egypt.pricePerSession,
  price_gulf: PRICING.regions.gulf.pricePerLevel,
  currency_gulf: PRICING.regions.gulf.currency,
  delivery_mode: "online",
  default_group_capacity: 6,
  contact_email: "",
  contact_phone: "",
};

export function priceFor(region: Region, settings?: Settings) {
  if (region === "egypt" && HOLIDAY_OFFER.enabled)
    return { amount: HOLIDAY_OFFER.egyptPricePerLevel, currency: "EGP" };
  if (region === "egypt")
    return { amount: settings?.price_egypt ?? PRICING.regions.egypt.pricePerLevel,
             currency: settings?.currency_egypt ?? "EGP" };
  return { amount: settings?.price_gulf ?? PRICING.regions.gulf.pricePerLevel,
           currency: settings?.currency_gulf ?? "USD" };
}
export function formatPrice(region: Region, settings?: Settings) {
  const { amount, currency } = priceFor(region, settings);
  return `${amount.toLocaleString("en-US")} ${currency}`;
}
