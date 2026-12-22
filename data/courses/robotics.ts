import type { Course } from "@/lib/types";
export const robotics: Course = {
  id: "robotics", slug: "robotics", title: "Robotics",
  tagline: "From your first circuit to your own AI-powered robot",
  tagline_ar: "من أول دائرة كهربائية لروبوت ذكاء اصطناعي من صنعك",
  ages: "12+", color: "from-navy-800 to-navy-600", accent: "#ff6a00",
  animation: "robotics", active: true, sort_order: 1,
  levels: [
    { title: "Basic Electronics", description: "Understand circuits, components and how power flows.", description_ar: "افهم الدوائر والمكونات وسريان التيار.", final_project: "Mini Home Security Board" },
    { title: "Arduino Fundamentals", description: "Program an Arduino and control outputs with code.", description_ar: "برمج الأردوينو وتحكم في المخرجات بالكود.", final_project: "Simon Says Memory Game" },
    { title: "Arduino with Sensors", description: "Read the environment and make your robot respond.", description_ar: "اقرأ البيئة حوالين الروبوت وخليه يستجيب.", final_project: "Autonomous Delivery Rover" },
    { title: "ESP32 and the Internet of Things", description: "Connect your projects to the internet and control them remotely.", description_ar: "وصّل مشاريعك بالإنترنت وتحكم فيها عن بُعد.", final_project: "Smart Home Hub" },
    { title: "AI with Electronics", description: "Add intelligence — vision, decision and machine learning.", description_ar: "ضيف ذكاء: رؤية وقرار وتعلم آلة.", final_project: "Personal AI Robot Assistant" },
  ],
};
