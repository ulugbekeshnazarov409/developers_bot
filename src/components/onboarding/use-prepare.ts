"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { Channel, Member } from "@/lib/types";
import type { Profile } from "@/store/app-store";

export type TaskId = "profile" | "stack" | "recs" | "comms";
export type TaskState = { status: "idle" | "running" | "done" | "error"; count?: number };
const IDS: TaskId[] = ["profile", "stack", "recs", "comms"];
const initial = (): Record<TaskId, TaskState> => ({ profile: { status: "idle" }, stack: { status: "idle" }, recs: { status: "idle" }, comms: { status: "idle" } });

/**
 * Runs the real operations behind "preparing your profile", in order, and reports each one's true state.
 * `start()` resumes from the first task that has not finished, so Retry never repeats completed work.
 */
export function usePrepare(profile: Profile) {
  const [tasks, setTasks] = useState(initial);
  const running = useRef(false);
  const doneRef = useRef<Set<TaskId>>(new Set());
  const profileRef = useRef(profile);
  useEffect(() => { profileRef.current = profile; });

  const set = (id: TaskId, s: TaskState) => setTasks((t) => ({ ...t, [id]: s }));

  const start = useCallback(async () => {
    if (running.current) return; // no duplicate submissions
    running.current = true;
    try {
      for (const id of IDS) {
        if (doneRef.current.has(id)) continue;
        set(id, { status: "running" });
        const p = profileRef.current;
        try {
          let count: number | undefined;
          if (id === "profile") {
            await api("/me", { method: "PATCH", json: { name: p.name.trim(), role: p.directions[0] ?? p.role, directions: p.directions, headline: p.headline.trim(), language: p.language, level: p.level, goals: p.goals, onboardingStep: 4 } });
          } else if (id === "stack") {
            await api("/me", { method: "PATCH", json: { stack: p.stack } });
          } else if (id === "recs") {
            count = (await api<Member[]>("/members")).length;
          } else {
            count = (await api<Channel[]>("/channels")).length;
          }
          doneRef.current.add(id);
          set(id, { status: "done", count });
        } catch {
          set(id, { status: "error" });
          return;
        }
      }
    } finally { running.current = false; }
  }, []);

  const failed = IDS.some((id) => tasks[id].status === "error");
  const allDone = IDS.every((id) => tasks[id].status === "done");
  const busy = IDS.some((id) => tasks[id].status === "running");
  return { tasks, ids: IDS, start, failed, allDone, busy };
}
