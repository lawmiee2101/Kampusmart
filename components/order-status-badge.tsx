// Colored tag for an order's status, the same on every page.
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { OrderStatus } from "@/lib/types";

// Badge style for each status
const variant: Record<OrderStatus, "default" | "secondary" | "outline" | "destructive"> = {
  Pending: "outline",
  Confirmed: "secondary",
  "Ready for Pickup": "default",
  Completed: "secondary",
  Cancelled: "destructive",
};

// Use it like <OrderStatusBadge status={order.status} />
// Every status is the same width (as wide as "Ready for Pickup") so lists and tables line up.
export function OrderStatusBadge({ status, className }: { status: OrderStatus; className?: string }) {
  return <Badge variant={variant[status]} className={cn("w-32 justify-center", className)}>{status}</Badge>;
}