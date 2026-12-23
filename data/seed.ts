import type { StoreShape } from "@/lib/types";
import { COURSES } from "./courses";
import { DEFAULT_SETTINGS } from "./pricing";

/** Demo seed used when Supabase env vars are missing (local demo mode). */
export const SEED: StoreShape = {
  courses: COURSES,
  partners: [
    {
      id: "partner-hawa-engine", name: "محرك ألعاب كودك في الهواء (Hawa Engine)",
      logo_url: "/images/partners/codek-fel-hawa.png",
      website_url: "https://codak-felhawa.site",
      description: "محرك الألعاب الشريك لنا — جرّب الديمو، تصفح المتجر، وحمّل المحرك وابدأ صناعة لعبتك. | Our partner game engine — try the demo, browse the store and download the engine.",
      sort_order: 1, active: true,
    },
  ],
  results: [],
  bookings: [],
  media: [],
  settings: DEFAULT_SETTINGS,
  posts: [],
  studentProjects: [],
};
