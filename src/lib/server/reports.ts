import { z } from "zod";

export const REPORT_TARGETS = ["post", "comment", "user"] as const;
export const REPORT_REASONS = ["spam", "abuse", "offtopic", "scam", "other"] as const;

export const reportSchema = z.object({
  targetType: z.enum(REPORT_TARGETS),
  targetId: z.string().min(1).max(40),
  reason: z.enum(REPORT_REASONS),
  note: z.string().trim().max(500).default(""),
});
