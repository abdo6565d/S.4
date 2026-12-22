import { robotics } from "./robotics";
import { gameDevelopment } from "./game-development";
import { mobileDevelopment } from "./mobile-development";
import { webDevelopment } from "./web-development";
import { design3d } from "./3d-design";
export const COURSES = [robotics, gameDevelopment, mobileDevelopment, webDevelopment, design3d];
export const courseBySlug = (slug: string) => COURSES.find((c) => c.slug === slug);
