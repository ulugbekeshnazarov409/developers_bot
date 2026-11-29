import { cn } from "@/lib/utils"
import { Loader2Icon } from "@/components/icons"


function Spinner({ className, ...props }: React.ComponentProps<"svg">) {
  return (
    <Loader2Icon className={cn("size-4 animate-spin", className)} data-slot="spinner"
      role="status"
      aria-label="Loading"
      {...props} />
  )
}

export { Spinner }
