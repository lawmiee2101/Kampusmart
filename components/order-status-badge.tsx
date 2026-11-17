// Colored tag for an order's status, the same on every page.
import { Badge } from "@/components/ui/badge";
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
export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge variant={variant[status]}>{status}</Badge>;
}