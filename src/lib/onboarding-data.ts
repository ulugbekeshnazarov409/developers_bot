import {
  Bug, Rocket, GraduationCap, Layers, Wand2, SearchCode, type LucideIcon,
  Smartphone, Globe, Server, Brain, Database, Cpu,
} from "lucide-react";

export type Option = { id: string; label: string; description?: string; icon?: LucideIcon };

export const ROLES: Option[] = [
  { id: "web", label: "Web developer", description: "React, Next.js, frontend & fullstack", icon: Globe },
  { id: "mobile", label: "Mobile developer", description: "React Native, Expo, Swift, Kotlin", icon: Smartphone },
  { id: "backend", label: "Backend developer", description: "APIs, databases, realtime", icon: Server },
  { id: "ai", label: "AI engineer", description: "LLMs, agents, RAG, tools", icon: Brain },
  { id: "data", label: "Data / DevOps", description: "Pipelines, infra, observability", icon: Database },
  { id: "student", label: "Learner", description: "Learning to code, building first projects", icon: Cpu },
];

export const STACK: string[] = [
  "TypeScript", "React", "Next.js", "React Native", "Expo", "Node.js", "NestJS",
  "PostgreSQL", "Prisma", "Drizzle", "Tailwind", "shadcn/ui", "Swift", "Kotlin",
  "Python", "Go", "Docker", "tRPC", "GraphQL", "Redis",
];

export const LEVELS: Option[] = [
  { id: "junior", label: "Junior", description: "0–2 yil. Tushuntirish va qadamlar kerak" },
  { id: "middle", label: "Middle", description: "2–5 yil. Qisqa va aniq javoblar" },
  { id: "senior", label: "Senior", description: "5+ yil. Arxitektura va trade-offlar" },
];

export const GOALS: Option[] = [
  { id: "debug", label: "Debug qilish", description: "Xatolarning root-cause'ini topish", icon: Bug },
  { id: "review", label: "Code review", description: "PR va kodni senior ko'zi bilan ko'rish", icon: SearchCode },
  { id: "build", label: "Feature yaratish", description: "Noldan production-ready kod", icon: Rocket },
  { id: "arch", label: "Arxitektura", description: "System design va tanlovlar", icon: Layers },
  { id: "learn", label: "O'rganish", description: "Tushunchalar va best practices", icon: GraduationCap },
  { id: "refactor", label: "Refactor", description: "Kodni tozalash va optimallashtirish", icon: Wand2 },
];

export const TONES: Option[] = [
  { id: "concise", label: "Qisqa", description: "Faqat kerakli narsa, kod bilan" },
  { id: "balanced", label: "Muvozanatli", description: "Qisqa tushuntirish + kod" },
  { id: "detailed", label: "Batafsil", description: "Chuqur izoh va muqobillar" },
];

export const LANGUAGES: Option[] = [
  { id: "uz", label: "O'zbekcha" },
  { id: "en", label: "English" },
  { id: "ru", label: "Русский" },
];
