// Skeleton: grey placeholder shapes shown while a page is still loading.
// A ready-made shadcn/ui component, styled with Tailwind to match KampusMart.

import { cn } from "cn"

function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      className={cn("animate-pulse rounded-md bg-muted", className)}
      {...props}
    />
  )
}

export { Skeleton }
