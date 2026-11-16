// The seller's incoming orders in a table, with buttons to move each order
// through its stages: Pending -> Confirmed -> Ready for Pickup -> Completed (or Cancelled).
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getOrdersForShop, getShopByOwner, updateOrderStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Order, OrderStatus } from "@/lib/types";

// For each status: the button label and the status it moves the order to.
// Completed and Cancelled have no next step, so no button shows for them.
const nextStep: Partial<Record<OrderStatus, { label: string; to: OrderStatus }>> = {
  Pending: { label: "Accept", to: "Confirmed" },
  Confirmed: { label: "Mark as ready", to: "Ready for Pickup" },
  "Ready for Pickup": { label: "Complete", to: "Completed" },
};

export default function SellerOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);

  // Load this seller's shop, then its orders (newest first).
  async function refresh() {
    const shop = await getShopByOwner(user!.id);
    if (shop) setOrders((await getOrdersForShop(shop.id)).reverse());
  }
  useEffect(() => { if (user) refresh(); }, [user]);

  // Change an order's status, confirm it with a message, and reload the table.
  async function move(order: Order, to: OrderStatus) {
    await updateOrderStatus(order.id, to);
    toast.success(`Order #${order.id} is now ${to}.`);
    refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-bold">Orders</h1>

      {/* overflow-x-auto lets the table scroll sideways on phones */}
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Order</TableHead>
              <TableHead>Items</TableHead>
              <TableHead>Pickup</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Action</TableHead>
            </TableRow>
          </TableHeader>

          <TableBody>
            {/* One row per order */}
            {orders.map((o) => (
              <TableRow key={o.id}>
                <TableCell>#{o.id}</TableCell>
                <TableCell>{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</TableCell>
                <TableCell>{o.pickupPoint}<br />{o.schedule}</TableCell>

                {/* Payment method, plus a link to the GCash/Maya screenshot if there is one */}
                <TableCell>
                  {o.paymentMethod}
                  {o.proofOfPayment && <a href={o.proofOfPayment} target="_blank" className="block underline">View proof</a>}
                </TableCell>

                <TableCell><OrderStatusBadge status={o.status} /></TableCell>

                {/* Action buttons: the next step, plus Decline for pending orders */}
                <TableCell className="flex gap-2">
                  {nextStep[o.status] && (
                    <Button size="sm" onClick={() => move(o, nextStep[o.status]!.to)}>{nextStep[o.status]!.label}</Button>
                  )}
                  {o.status === "Pending" && (
                    <Button size="sm" variant="outline" onClick={() => move(o, "Cancelled")}>Decline</Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}