import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import type { Job, JobType, Workplace } from "@/lib/types";
import { authorSelect } from "./serialize";

export const JOB_TYPES = ["fulltime", "parttime", "contract", "freelance", "internship"] as const;
export const WORKPLACES = ["remote", "hybrid", "onsite"] as const;
export const JOB_DAYS = 30;

export const jobSchema = z.object({
  title: z.string().trim().min(3).max(100),
  company: z.string().trim().min(2).max(80),
  type: z.enum(JOB_TYPES),
  workplace: z.enum(WORKPLACES),
  city: z.string().trim().max(60).default(""),
  level: z.enum(["", "junior", "middle", "senior", "lead"]).default(""),
  salaryMin: z.number().int().min(0).max(10_000_000_000).nullable().default(null),
  salaryMax: z.number().int().min(0).max(10_000_000_000).nullable().default(null),
  currency: z.enum(["USD", "UZS", "EUR", "RUB"]).default("USD"),
  skills: z.array(z.string().trim().min(1).max(30)).max(12).default([]),
  description: z.string().trim().min(20).max(4000),
  applyUrl: z.string().trim().max(300).refine((v) => v === "" || /^https:\/\//.test(v), "https only").default(""),
}).refine((j) => j.salaryMin == null || j.salaryMax == null || j.salaryMin <= j.salaryMax, { message: "salary range", path: ["salaryMax"] });

export const jobInclude = { owner: { select: authorSelect } } satisfies Prisma.JobInclude;
type JobRow = Prisma.JobGetPayload<{ include: typeof jobInclude }>;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9+#]/g, "");

export const toJob = (j: JobRow, viewer: { id: string; stack: string[] }): Job => {
  const mine = new Set(viewer.stack.map(norm));
  return {
    id: j.id, title: j.title, company: j.company, type: j.type as JobType, workplace: j.workplace as Workplace, city: j.city, level: j.level,
    salaryMin: j.salaryMin, salaryMax: j.salaryMax, currency: j.currency, skills: j.skills, description: j.description, applyUrl: j.applyUrl,
    closed: j.closed, createdAt: j.createdAt.getTime(), expiresAt: j.expiresAt.getTime(), expired: j.expiresAt.getTime() < Date.now(), owner: j.owner, mine: j.ownerId === viewer.id,
    match: j.skills.filter((s) => mine.has(norm(s))).length,
  };
};
