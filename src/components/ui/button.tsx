"use client";
import * as React from "react";
import { Button as BaseButton } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
import { haptic } from "@/lib/haptics";

const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-md font-medium outline-none transition-[background-color,opacity,transform,border-color] duration-150 focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40 active:scale-[0.985] [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-[18px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:opacity-90",
        secondary: "border border-border bg-secondary text-foreground hover:bg-accent",
        outline: "border border-border bg-transparent text-foreground hover:bg-secondary",
        ghost: "text-foreground hover:bg-secondary",
        destructive: "border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/15",
        link: "h-auto p-0 text-foreground underline underline-offset-4 hover:opacity-80",
      },
      size: {
        default: "h-9 px-3.5 text-[length:calc(0.84375rem*var(--fs-scale))]",
        lg: "h-11 px-5 text-[length:calc(0.9375rem*var(--fs-scale))]",
        sm: "h-8 px-3 text-[length:calc(0.8125rem*var(--fs-scale))]",
        icon: "size-9",
        "icon-lg": "size-11",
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
      data-variant={variant ?? "default"}
      className={cn(buttonVariants({ variant, size }), className as string)}
      onClick={(e) => { if (!noHaptic) haptic.impact("light"); onClick?.(e); }}
      {...props}
    />
  );
}

export { Button, buttonVariants };
