import type { StoreShape } from "@/lib/types";
import { COURSES } from "./courses";
import { DEFAULT_SETTINGS } from "./pricing";

/** Demo seed used when Supabase env vars are missing (local demo mode). */
export const SEED: StoreShape = {
  courses: COURSES,
  partners: [],
  results: [],
  bookings: [],
  media: [],
  settings: DEFAULT_SETTINGS,
  posts: [
    {
      id: "seed-welcome", slug: "welcome-to-mindforge",
      title: "Welcome to MindForge",
      excerpt: "Our new website is here — explore courses, levels and final projects.",
      body: "Welcome to MindForge — STEAM and Robotics Education.\n\nExplore our five course tracks: Robotics, Game Development, Mobile Development, Web Development and 3D Design. Every level is 8 sessions, 2 sessions per week over 4 weeks, and ends with a final project.\n\n(This is demo content — edit or delete it from the Admin Portal.)",
      cover_url: "", status: "published", created_at: new Date().toISOString(),
    },
    {
      id: "seed-levels", slug: "how-levels-work",
      title: "How a MindForge level works",
      excerpt: "8 sessions, 2 per week, 4 weeks — and a final project to present.",
      body: "Each level runs for 8 sessions at 2 sessions per week, finishing in 4 weeks.\n\nEgypt: 980 EGP per level instead of 1,400 (30% holiday discount). Gulf & International: 100 USD per level.\n\n(This is demo content — edit or delete it from the Admin Portal.)",
      cover_url: "", status: "published", created_at: new Date().toISOString(),
    },
  ],
};
