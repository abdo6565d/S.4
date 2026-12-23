import type { Course } from "@/lib/types";
export const robotics: Course = {
  id: "robotics", slug: "robotics", title: "Robotics",
  tagline: "He starts with his first electric circuit and ends with a smart robot he built himself.",
  tagline_ar: "يبدأ من أول دائرة كهربائية، ويوصل في النهاية لروبوت ذكي من صنعه.",
  ages: "7+", color: "from-navy-800 to-navy-600", accent: "#ff6a00",
  animation: "robotics", active: true, sort_order: 1,
  levels: [
    { title: "Basic Electronics", description: "Understand circuits, components and how power flows.", description_ar: "يفهم الدوائر والمكونات وسريان التيار.", final_project: "Mini Home Security Board — a board that senses movement or an opened door and sounds an alarm.", final_project_ar: "لوحة أمان منزلية صغيرة — لوحة تحس بالحركة أو فتح الباب وتشغّل إنذارًا." },
    { title: "Arduino Fundamentals", description: "Program an Arduino and control outputs with code.", description_ar: "يبرمج الأردوينو ويتحكم في المخرجات بالكود.", final_project: "Simon Says Memory Game — a light-and-sound game that tests how well you remember the sequence.", final_project_ar: "لعبة ذاكرة بالأضواء والأصوات — اللعبة تعرض تسلسلًا واللاعب يعيده بالترتيب الصحيح." },
    { title: "Arduino with Sensors", description: "Read the environment and make your robot respond.", description_ar: "يقرأ البيئة حول الروبوت ويجعله يستجيب لها.", final_project: "Autonomous Delivery Rover — a small rover that drives itself and avoids obstacles on its way.", final_project_ar: "عربة توصيل ذاتية القيادة — عربة صغيرة تتحرك بنفسها وتتجنب العوائق في طريقها." },
    { title: "ESP32 and the Internet of Things", description: "Connect your projects to the internet and control them remotely.", description_ar: "يوصّل مشاريعه بالإنترنت ويتحكم فيها عن بُعد.", final_project: "Smart Home Hub — control lights and devices at home from a phone, from anywhere.", final_project_ar: "مركز تحكم للبيت الذكي — يتحكم في الإضاءة والأجهزة في البيت من الموبايل ومن أي مكان." },
    { title: "AI with Electronics", description: "Add intelligence — vision, decision and machine learning.", description_ar: "يضيف ذكاءً لمشاريعه: رؤية وقرار وتعلم آلة.", final_project: "Personal AI Robot Assistant — a robot that sees, understands commands and responds on its own.", final_project_ar: "مساعد روبوت ذكي — روبوت يرى ويفهم الأوامر ويستجيب بنفسه." },
  ],
};
