import type { Course } from "@/lib/types";
export const mobileDevelopment: Course = {
  id: "mobile-development", slug: "mobile-development", title: "Mobile Development",
  tagline: "From your first app to real coding with Flutter and Figma design",
  tagline_ar: "من أول تطبيق لبرمجة حقيقية بـ Flutter وتصميم Figma",
  ages: "11+", color: "from-sky-600 to-cyan-400", accent: "#0284c7",
  animation: "mobile", active: true, sort_order: 3,
  levels: [
    { title: "App Inventor Basics", description: "Screens, buttons and your first working app.", description_ar: "شاشات وأزرار وأول تطبيق شغال.", final_project: "My Pocket Helper App" },
    { title: "App Inventor Interactive Apps", description: "Sensors, animation and interactive games.", description_ar: "حساسات وأنيميشن وألعاب تفاعلية.", final_project: "Tilt Racer Game" },
    { title: "App Inventor Data and Cloud Apps", description: "Save data and connect your app to the cloud.", description_ar: "احفظ البيانات ووصّل تطبيقك بالسحابة.", final_project: "School Buddy App" },
    { title: "Pro Block-Based App Building", description: "Accounts, sign-in and social app features.", description_ar: "حسابات وتسجيل دخول وخصائص تطبيقات اجتماعية.", final_project: "Sign-In Social App" },
    { title: "Real Coding for Apps with Flutter", description: "Build cross-platform apps with real Dart code.", description_ar: "ابنِ تطبيقات لكل المنصات بكود Dart حقيقي.", final_project: "Habit Tracker Pro" },
    { title: "UI/UX Design with Figma", description: "Design beautiful app experiences like a pro.", description_ar: "صمم تجارب تطبيقات جميلة زي المحترفين.", final_project: "Dream App Prototype" },
  ],
};
