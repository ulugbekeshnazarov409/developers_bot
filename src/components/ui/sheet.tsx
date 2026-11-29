"use client";
import { Dialog as S } from "radix-ui";
import { cn } from "@/lib/utils";

const Sheet = S.Root;
const SheetTrigger = S.Trigger;
const SheetClose = S.Close;
const SheetTitle = S.Title;
function SheetContent({ className, children, ...props }: React.ComponentProps<typeof S.Content>) {
  return (
    <S.Portal>
      <S.Overlay className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in-0" />
      <S.Content
        className={cn("fixed inset-y-0 left-0 z-50 w-[300px] border-r bg-sidebar shadow-2xl data-[state=open]:animate-in data-[state=open]:slide-in-from-left", className)}
        {...props}
      >
        {children}
      </S.Content>
    </S.Portal>
  );
}
export { Sheet, SheetTrigger, SheetContent, SheetClose, SheetTitle };
