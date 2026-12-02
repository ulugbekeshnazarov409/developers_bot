import {
  Bug, Rocket, GraduationCap, Layers, SearchCode, Users, UserRoundCheck, TrendingUp,
  Smartphone, Server, Brain, Database, Monitor, Boxes, Cloud, BookOpen,
  type LucideIcon,
} from "lucide-react";

/** Option ids + icons only; labels live in the i18n dictionaries (`role.<id>.l`, `goal.<id>.d`, ...). */
export type Option = { id: string; icon?: LucideIcon };
export type { LucideIcon };

/** Professional directions. The first one a user picks is stored as `User.role`; all of them as `User.directions`. */
export const ROLES: Option[] = [
  { id: "frontend", icon: Monitor }, { id: "backend", icon: Server }, { id: "fullstack", icon: Layers },
  { id: "mobile", icon: Smartphone }, { id: "ai", icon: Brain }, { id: "data", icon: Database },
  { id: "devops", icon: Cloud }, { id: "student", icon: GraduationCap },
];
/** Roles that may already exist on older profiles — still need labels even though they are no longer offered. */
export const KNOWN_ROLES: Option[] = [...ROLES, { id: "web", icon: Boxes }];

export const LEVELS: Option[] = [
  { id: "student" }, { id: "beginner" }, { id: "junior" }, { id: "middle" }, { id: "senior" }, { id: "lead" },
];
export const GOALS: Option[] = [
  { id: "review", icon: SearchCode }, { id: "debug", icon: Bug }, { id: "arch", icon: Layers },
  { id: "build", icon: Rocket }, { id: "learn", icon: BookOpen }, { id: "collab", icon: Users },
  { id: "mentor", icon: UserRoundCheck }, { id: "career", icon: TrendingUp },
];
export const TONES: Option[] = [{ id: "concise" }, { id: "balanced" }, { id: "detailed" }];

export type TechCategory = { id: string; items: string[] };
/** Technologies grouped for the picker. A name appears once, so selection can never contain duplicates. */
export const TECH_CATEGORIES: TechCategory[] = [
  { id: "frontend", items: ["React", "Next.js", "Vue", "Nuxt", "Angular", "Svelte", "Astro", "Tailwind", "shadcn/ui", "Redux", "TanStack Query", "Zustand", "Vite", "Three.js", "Framer Motion"] },
  { id: "backend", items: ["Node.js", "NestJS", "Express", "Fastify", "Django", "FastAPI", "Flask", "Spring Boot", "Laravel", "ASP.NET", "Rails", "tRPC", "GraphQL", "gRPC"] },
  { id: "mobile", items: ["React Native", "Expo", "Flutter", "SwiftUI", "Jetpack Compose", "Android SDK", "iOS SDK", "Capacitor"] },
  { id: "database", items: ["PostgreSQL", "MySQL", "MongoDB", "Redis", "SQLite", "Prisma", "Drizzle", "Supabase", "Firebase", "Elasticsearch", "ClickHouse"] },
  { id: "devops", items: ["Docker", "Kubernetes", "AWS", "GCP", "Azure", "Terraform", "GitHub Actions", "Nginx", "Linux", "Vercel", "Cloudflare"] },
  { id: "ai", items: ["PyTorch", "TensorFlow", "scikit-learn", "LangChain", "LlamaIndex", "OpenAI API", "Hugging Face", "RAG", "Pandas", "NumPy", "Jupyter"] },
  { id: "languages", items: ["TypeScript", "JavaScript", "Python", "Go", "Rust", "Java", "Kotlin", "Swift", "C#", "C++", "PHP", "Ruby", "Dart", "SQL"] },
  { id: "tools", items: ["Git", "GitHub", "Figma", "VS Code", "Postman", "Vitest", "Jest", "Playwright", "ESLint", "Webpack", "Turborepo"] },
];

/** Flat list (profile editor suggestions, search). */
export const STACK: string[] = [...new Set(TECH_CATEGORIES.flatMap((c) => c.items))];

/** Case-insensitive de-duplicating toggle. */
export function toggleItem(list: string[], value: string): string[] {
  const key = value.toLowerCase();
  return list.some((x) => x.toLowerCase() === key) ? list.filter((x) => x.toLowerCase() !== key) : [...list, value];
}
