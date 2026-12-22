import type { Course } from "@/lib/types";
export const gameDevelopment: Course = {
  id: "game-development", slug: "game-development", title: "Game Development",
  tagline: "From block coding to your own 3D game in Unity",
  tagline_ar: "من البرمجة بالبلوكات للعبة ثلاثية الأبعاد من صنعك في Unity",
  ages: "9+", color: "from-violet-700 to-fuchsia-500", accent: "#8b5cf6",
  animation: "game", active: true, sort_order: 2,
  levels: [
    { title: "Game Basics with Scratch", description: "Sprites, events, loops and your first playable game.", description_ar: "شخصيات وأحداث وحلقات وأول لعبة قابلة للعب.", final_project: "Space Defender Arcade" },
    { title: "Smarter Games with PictoBlox", description: "Add AI and camera gestures to your games.", description_ar: "ضيف ذكاء اصطناعي وتحكم بالإيماءات لألعابك.", final_project: "Gesture-Controlled Space Shooter" },
    { title: "3D Worlds with Kodu Game Lab", description: "Build and program 3D adventure worlds.", description_ar: "ابنِ وبرمج عوالم مغامرات ثلاثية الأبعاد.", final_project: "My 3D Adventure World" },
    { title: "Unity Foundations and C#", description: "Real game engine, real code with C#.", description_ar: "محرك ألعاب حقيقي وكود حقيقي بـ C#.", final_project: "Coin Rush" },
    { title: "2D Game Development in Unity", description: "Physics, levels, enemies and game feel in 2D.", description_ar: "فيزياء ومراحل وأعداء وإحساس لعب في 2D.", final_project: "Complete 2D Platformer" },
    { title: "3D Game Development in Unity", description: "Design, build and publish a complete 3D game.", description_ar: "صمم وابنِ وانشر لعبة 3D كاملة.", final_project: "My Own 3D Game" },
  ],
};
