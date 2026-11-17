// Seller's orders: accept, prepare, mark ready, complete or decline.
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getOrdersForShop, getShopByOwner, getUsers, updateOrderStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatSchedule } from "@/lib/format";
import { save } from "@/lib/storage";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { ProofDialog } from "@/components/proof-dialog";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Order, OrderStatus, User } from "@/lib/types";

// What the main button does at each stage
const nextStep: Partial<Record<OrderStatus, { label: string; to: OrderStatus }>> = {
  Pending: { label: "Accept", to: "Confirmed" },
  Confirmed: { label: "Mark as ready", to: "Ready for Pickup" },
  "Ready for Pickup": { label: "Complete", to: "Completed" },
};
// How each payment method is written in the table
const paymentLabel = { cash: "Cash on meet-up", gcash: "GCash", maya: "Maya" } as const;

// The seller's orders page (/seller/orders)
export default function SellerOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [buyers, setBuyers] = useState<User[]>([]);

  // Load this shop's orders (newest first) and the buyers' names
  function refresh() {
    if (!user) return;
    getShopByOwner(user.id).then(async (shop) => {
      if (!shop) return;
      const list = (await getOrdersForShop(shop.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      setOrders(list);
      save(`seen-order-ids:${shop.id}`, list.map((o) => o.id)); // clears the "new order" alert on the overview
    });
    getUsers().then(setBuyers);
  }
  useEffect(refresh, [user]);

  // Move an order to its next status, then reload
  async function move(order: Order, to: OrderStatus) {
    await updateOrderStatus(order.id, to);
    toast.success(`Order #${order.id} is now ${to}.`);
    refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-bold">Orders</h1>

      {orders.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader><EmptyTitle>No orders yet</EmptyTitle><EmptyDescription>New orders from buyers will show up here.</EmptyDescription></EmptyHeader>
        </Empty>
      ) : (
        // overflow-x-auto lets the table scroll sideways on phones
        <div className="overflow-x-auto rounded-2xl border bg-card">
          <Table className="min-w-[860px]">
            {/* Column titles */}
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Buyer</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Pickup</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* One row per order */}
              {orders.map((o) => {
                const buyer = buyers.find((b) => b.id === o.buyerId);
                return (
                  <TableRow key={o.id} className="align-top">
                    {/* Order number + total, buyer + phone number */}
                    <TableCell className="font-medium">#{o.id}<div className="text-xs text-muted-foreground">₱{o.total.toLocaleString()}</div></TableCell>
                    <TableCell>{buyer?.name ?? "Buyer"}<div className="text-xs text-muted-foreground">{buyer?.contactNumber}</div></TableCell>
                    <TableCell className="whitespace-normal">
                      {/* What they ordered, plus the buyer's note */}
                      {o.items.map((i) => <div key={i.productId + (i.variant ?? "")}>{i.quantity} × {i.name}{i.variant && ` (${i.variant})`}</div>)}
                      {o.notes && <div className="mt-1 text-xs text-muted-foreground">Note: {o.notes}</div>}
                    </TableCell>
                    {/* Where and when, then payment (with "View proof" for GCash/Maya) */}
                    <TableCell className="whitespace-normal">{o.pickupPoint}<div className="text-xs text-muted-foreground">{formatSchedule(o.schedule)}</div></TableCell>
                    <TableCell>{paymentLabel[o.paymentMethod]}{o.proofOfPayment && <div><ProofDialog src={o.proofOfPayment} orderId={o.id} /></div>}</TableCell>
                    <TableCell><OrderStatusBadge status={o.status} /></TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {/* Main button (Accept / Mark as ready / Complete), and Decline before the order is ready */}
                        {nextStep[o.status] && <Button size="sm" onClick={() => move(o, nextStep[o.status]!.to)}>{nextStep[o.status]!.label}</Button>}
                        {(o.status === "Pending" || o.status === "Confirmed") && (
                          <ConfirmButton title={`Decline order #${o.id}?`} description="The buyer will see it as cancelled, and the items go back into stock." confirmLabel="Decline order" onConfirm={() => move(o, "Cancelled")}>
                            <Button size="sm" variant="outline">Decline</Button>
                          </ConfirmButton>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
