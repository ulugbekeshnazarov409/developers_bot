"use client";
import { Switch as S } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

function Switch({ className, ...props }: React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      className={cn("relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full border border-border bg-secondary p-0.5 outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 data-[checked]:border-transparent data-[checked]:bg-primary", className as string)}
      {...props}
    >
      <S.Thumb className="size-[27px] rounded-full bg-foreground/80 shadow-sm transition-transform duration-200 data-[checked]:translate-x-5 data-[checked]:bg-primary-foreground" />
    </S.Root>
  );
}
export { Switch };
