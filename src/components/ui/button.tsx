"use client";
import * as React from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-xl text-[15px] font-semibold outline-none transition-[transform,opacity,background-color] duration-150 focus-visible:ring-[3px] focus-visible:ring-ring/40 disabled:pointer-events-none disabled:opacity-40 active:scale-[0.97] [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:opacity-90",
        secondary: "bg-primary/12 text-primary hover:bg-primary/18",
        ghost: "text-primary hover:bg-primary/10",
        outline: "border bg-card hover:bg-secondary",
        destructive: "bg-destructive/12 text-destructive hover:bg-destructive/18",
      },
      size: {
        default: "h-11 px-5",
        lg: "h-[52px] rounded-2xl px-6 text-[16px]",
        sm: "h-9 rounded-lg px-3.5 text-sm",
        icon: "size-10 rounded-full",
        "icon-lg": "size-11 rounded-full",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type Props = React.ComponentProps<typeof BaseButton> & VariantProps<typeof buttonVariants> & { noHaptic?: boolean };

function Button({ className, variant, size, noHaptic, onClick, ...props }: Props) {
  return (
    <BaseButton
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className as string)}
      onClick={(e) => { if (!noHaptic) haptic.impact("light"); onClick?.(e); }}
      {...props}
    />
  );
}

export { Button, buttonVariants };
