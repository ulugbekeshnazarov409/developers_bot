"use client";
import { DropdownMenu as D } from "radix-ui";
import { cn } from "@/lib/utils";

const DropdownMenu = D.Root;
const DropdownMenuTrigger = D.Trigger;
function DropdownMenuContent({ className, sideOffset = 6, ...props }: React.ComponentProps<typeof D.Content>) {
  return (
    <D.Portal>
      <D.Content
        sideOffset={sideOffset}
        className={cn("z-50 min-w-56 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-xl animate-in fade-in-0 zoom-in-95", className)}
        {...props}
      />
    </D.Portal>
  );
}
function DropdownMenuItem({ className, ...props }: React.ComponentProps<typeof D.Item>) {
  return (
    <D.Item
      className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent data-[highlighted]:text-accent-foreground", className)}
      {...props}
    />
  );
}
const DropdownMenuLabel = ({ className, ...props }: React.ComponentProps<typeof D.Label>) => (
  <D.Label className={cn("px-2.5 py-1.5 text-xs font-medium text-muted-foreground", className)} {...props} />
);
const DropdownMenuSeparator = ({ className, ...props }: React.ComponentProps<typeof D.Separator>) => (
  <D.Separator className={cn("-mx-1 my-1.5 h-px bg-border", className)} {...props} />
);
export { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator };
