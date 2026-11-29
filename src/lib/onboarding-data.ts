import {
  Bug, Rocket, GraduationCap, Layers, Wand2, SearchCode, type LucideIcon,
  Smartphone, Globe, Server, Brain, Database, Cpu,
} from "@/components/icons";

/** Option ids + icons only; labels live in the i18n dictionaries (`role.<id>.l`, `goal.<id>.d`, ...). */
export type Option = { id: string; icon?: LucideIcon };

export const ROLES: Option[] = [
  { id: "web", icon: Globe }, { id: "mobile", icon: Smartphone }, { id: "backend", icon: Server },
  { id: "ai", icon: Brain }, { id: "data", icon: Database }, { id: "student", icon: Cpu },
];
export const LEVELS: Option[] = [{ id: "junior" }, { id: "middle" }, { id: "senior" }];
export const GOALS: Option[] = [
  { id: "debug", icon: Bug }, { id: "review", icon: SearchCode }, { id: "build", icon: Rocket },
  { id: "arch", icon: Layers }, { id: "learn", icon: GraduationCap }, { id: "refactor", icon: Wand2 },
];
export const TONES: Option[] = [{ id: "concise" }, { id: "balanced" }, { id: "detailed" }];

export const STACK: string[] = [
  "TypeScript", "React", "Next.js", "React Native", "Expo", "Node.js", "NestJS",
  "PostgreSQL", "Prisma", "Drizzle", "Tailwind", "shadcn/ui", "Swift", "Kotlin",
  "Python", "Go", "Docker", "tRPC", "GraphQL", "Redis",
];
