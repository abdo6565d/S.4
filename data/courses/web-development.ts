import type { Course } from "@/lib/types";
const cap = "Level capstone project";
export const webDevelopment: Course = {
  id: "web-development", slug: "web-development", title: "Web Development",
  tagline: "Age tracks from first web page to full-stack developer",
  tagline_ar: "مسارات عمرية من أول صفحة ويب لمطور Full-Stack",
  ages: "9–18", color: "from-teal-600 to-emerald-400", accent: "#0d9488",
  animation: "web", active: true, sort_order: 4,
  levels: [
    { track: "Web Explorers · Ages 9–11", title: "HTML Basics", description: "Build your first web pages with HTML.", description_ar: "ابنِ أول صفحات ويب بـ HTML.", final_project: cap },
    { track: "Web Explorers · Ages 9–11", title: "Styling with CSS", description: "Colors, layout and beautiful pages with CSS.", description_ar: "ألوان وتنسيق وصفحات جميلة بـ CSS.", final_project: cap },
    { track: "Web Explorers · Ages 9–11", title: "Fun with JavaScript", description: "Make pages interactive with JavaScript.", description_ar: "خلّي الصفحات تفاعلية بـ JavaScript.", final_project: cap },
    { track: "Web Builders · Ages 12–14", title: "HTML5 and Responsive CSS", description: "Modern, mobile-friendly responsive sites.", description_ar: "مواقع حديثة متجاوبة مع الموبايل.", final_project: cap },
    { track: "Web Builders · Ages 12–14", title: "JavaScript Essentials", description: "Core JavaScript for real interactivity.", description_ar: "أساسيات JavaScript لتفاعل حقيقي.", final_project: cap },
    { track: "Web Builders · Ages 12–14", title: "JSON and APIs", description: "Fetch live data from APIs.", description_ar: "هات بيانات حية من الـ APIs.", final_project: cap },
    { track: "Web Builders · Ages 12–14", title: "React and Cloud Database", description: "Component-based apps with cloud data.", description_ar: "تطبيقات بمكونات وبيانات سحابية.", final_project: cap },
    { track: "Web Developers · Ages 15–18", title: "HTML, CSS and Git", description: "Professional workflow with version control.", description_ar: "شغل احترافي مع التحكم في النسخ.", final_project: cap },
    { track: "Web Developers · Ages 15–18", title: "Modern JavaScript", description: "ES6+, modules, async and tooling.", description_ar: "JavaScript حديثة وأدوات احترافية.", final_project: cap },
    { track: "Web Developers · Ages 15–18", title: "React", description: "Build production-style React applications.", description_ar: "ابنِ تطبيقات React بمستوى إنتاجي.", final_project: cap },
    { track: "Web Developers · Ages 15–18", title: "Backend and APIs with Node.js", description: "Servers and REST APIs with Node.js.", description_ar: "سيرفرات وREST APIs بـ Node.js.", final_project: cap },
    { track: "Web Developers · Ages 15–18", title: "Databases and Full-Stack", description: "Connect frontend, backend and database.", description_ar: "اربط الواجهة والباك إند وقاعدة البيانات.", final_project: cap },
  ],
};
