// cn() joins Tailwind class names and drops the ones that clash,
// e.g. cn("p-2", big && "p-4") keeps only p-4 when big is true. Used by the shadcn components.
export { cn } from "cn"
