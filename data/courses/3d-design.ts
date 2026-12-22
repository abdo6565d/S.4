import type { Course } from "@/lib/types";
const cap = "Level capstone project";
export const design3d: Course = {
  id: "3d-design", slug: "3d-design", title: "3D Design",
  tagline: "From Tinkercad creations to Fusion 360 product design",
  tagline_ar: "من إبداعات Tinkercad لتصميم منتجات بـ Fusion 360",
  ages: "8–18", color: "from-orange-500 to-amber-400", accent: "#f97316",
  animation: "design3d", active: true, sort_order: 5,
  levels: [
    { track: "Young Designers · Ages 8–10", title: "Tinkercad Basics", description: "Shapes, tools and your first 3D models.", description_ar: "أشكال وأدوات وأول نماذج 3D.", final_project: cap },
    { track: "Young Designers · Ages 8–10", title: "Creative Builds", description: "Combine shapes into creative designs.", description_ar: "ركّب الأشكال في تصميمات إبداعية.", final_project: cap },
    { track: "Young Designers · Ages 8–10", title: "Design Challenges", description: "Solve fun design challenges in 3D.", description_ar: "حل تحديات تصميم ممتعة في 3D.", final_project: cap },
    { track: "Junior Engineers · Ages 11–13", title: "Precision Design in Tinkercad", description: "Accurate measurements and clean models.", description_ar: "قياسات دقيقة ونماذج نظيفة.", final_project: cap },
    { track: "Junior Engineers · Ages 11–13", title: "Code and Circuits", description: "Mix 3D design with code and electronics.", description_ar: "امزج التصميم ثلاثي الأبعاد مع الكود والإلكترونيات.", final_project: cap },
    { track: "Junior Engineers · Ages 11–13", title: "Product Design and 3D Printing", description: "Design a product and print it for real.", description_ar: "صمم منتج واطبعه بجد.", final_project: cap },
    { track: "CAD Designers · Ages 13–18", title: "Tinkercad Fast Track", description: "Fast-track to confident 3D modeling.", description_ar: "طريق سريع لنمذجة 3D بثقة.", final_project: cap },
    { track: "CAD Designers · Ages 13–18", title: "Fusion 360 Foundations", description: "Professional CAD sketches and solids.", description_ar: "رسومات ومجسمات CAD احترافية.", final_project: cap },
    { track: "CAD Designers · Ages 13–18", title: "Parts and Assemblies", description: "Multi-part products that fit together.", description_ar: "منتجات متعددة الأجزاء بتتركب مع بعض.", final_project: cap },
    { track: "CAD Designers · Ages 13–18", title: "Parametric and Product Design", description: "Designs that adapt with parameters.", description_ar: "تصميمات بتتغير بالمعاملات.", final_project: cap },
    { track: "CAD Designers · Ages 13–18", title: "Idea to Product", description: "Take an idea all the way to a finished product.", description_ar: "خد فكرة لحد منتج نهائي كامل.", final_project: cap },
  ],
};
