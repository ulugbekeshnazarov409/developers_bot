"use client";
import { useEffect, useRef } from "react";
import { AlertCircle, Check, Circle, RotateCw } from "lucide-react";
import { Spinner } from "@/components/ui/spinner";
import { Button } from "@/components/ui/button";
import { Cell, Section } from "@/components/kit/cell";
import { useT, type Key } from "@/i18n";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";
import type { Profile } from "@/store/app-store";
import { StepHeading } from "./shared";
import { usePrepare, type TaskId, type TaskState } from "./use-prepare";

const LABEL: Record<TaskId, Key> = { profile: "ob.p.profile", stack: "ob.p.stack", recs: "ob.p.recs", comms: "ob.p.comms" };
const DONE: Partial<Record<TaskId, Key>> = { recs: "ob.p.recs.done", comms: "ob.p.comms.done" };

function Status({ s }: { s: TaskState }) {
  if (s.status === "done") return <Check className="size-[18px] text-primary" aria-hidden />;
  if (s.status === "running") return <Spinner className="size-[18px] text-text-2" />;
  if (s.status === "error") return <AlertCircle className="size-[18px] text-destructive" aria-hidden />;
  return <Circle className="size-[18px] text-border-strong" aria-hidden />;
}

export function StepPrepare({ profile, onState }: { profile: Profile; onState: (s: { allDone: boolean; busy: boolean }) => void }) {
  const { t } = useT();
  const { tasks, ids, start, failed, allDone, busy } = usePrepare(profile);
  const started = useRef(false);
  useEffect(() => { if (started.current) return; started.current = true; void start(); }, [start]);
  useEffect(() => { onState({ allDone, busy }); if (allDone) haptic.notify("success"); }, [allDone, busy, onState]);

  return (
    <div>
      <StepHeading title={allDone ? t("ob.p.ready", { name: profile.name.split(" ")[0] || "" }) : t("ob.p.title")} sub={allDone ? undefined : t("ob.p.sub")} />
      <Section>
        {ids.map((id) => {
          const s = tasks[id];
          const sub = s.status === "done" && DONE[id] && s.count != null ? t(DONE[id]!, { n: s.count }) : s.status === "error" ? t("ob.p.failed") : undefined;
          return <Cell key={id} title={t(LABEL[id])} subtitle={sub} trailing={<Status s={s} />} className={cn(s.status === "idle" && "opacity-50", s.status === "error" && "[&_.t-meta]:text-destructive")} />;
        })}
      </Section>
      {failed && !busy && (
        <Button variant="outline" size="lg" className="mt-4 w-full" onClick={() => void start()}>
          <RotateCw className="size-4" />{t("ob.retry")}
        </Button>
      )}
    </div>
  );
}
