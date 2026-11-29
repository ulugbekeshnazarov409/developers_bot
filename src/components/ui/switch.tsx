"use client";
import { Switch as S } from "@base-ui/react/switch";
import { cn } from "@/lib/utils";

function Switch({ className, ...props }: React.ComponentProps<typeof S.Root>) {
  return (
    <S.Root
      className={cn("relative inline-flex h-[31px] w-[51px] shrink-0 items-center rounded-full bg-muted-foreground/30 p-0.5 outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40 data-[checked]:bg-emerald-500", className as string)}
      {...props}
    >
      <S.Thumb className="size-[27px] rounded-full bg-white shadow-md transition-transform duration-200 data-[checked]:translate-x-5" />
    </S.Root>
  );
}
export { Switch };
