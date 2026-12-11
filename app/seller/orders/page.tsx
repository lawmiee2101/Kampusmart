// Seller's orders: accept, prepare, mark ready, complete or decline, and report a buyer to the admin.
"use client";

import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getOrdersForShop, getProductsForShop, getShopByOwner, getUsers, updateOrderStatus } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatSchedule } from "@/lib/format";
import { load, save } from "@/lib/storage";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { ProofDialog } from "@/components/proof-dialog";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
import { SuspendedAlert } from "@/components/suspended-alert";
import { ReportButton } from "@/components/report-button";
import { Badge } from "@/components/ui/badge";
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
  // orders = this shop's orders, buyers = every account (to show each buyer's name and number)
  const [orders, setOrders] = useState<Order[]>([]);
  const [buyers, setBuyers] = useState<User[]>([]);
  const [removedIds, setRemovedIds] = useState<string[]>([]); // this shop's products an admin took down

  // Cancelled orders show only once (same as My orders for buyers): the first time the seller opens this page
  // after an order is cancelled, so they know it happened. The next time, it's hidden. The admin can still see it.
  // hiddenRef = the cancelled orders already shown on an earlier visit, read once when the page opens.
  const hiddenRef = useRef<string[] | null>(null);

  // Load this shop's orders (newest first) and the buyers' names
  function refresh() {
    if (!user) return;
    getShopByOwner(user.id).then(async (shop) => {
      if (!shop) return;
      const list = (await getOrdersForShop(shop.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const key = `hidden-cancelled-shop:${shop.id}`;
      if (hiddenRef.current === null) hiddenRef.current = load<string[]>(key, []);
      const hidden = hiddenRef.current;
      // Remember every cancelled order shown now, so it's gone on the next visit
      save(key, Array.from(new Set([...hidden, ...list.filter((o) => o.status === "Cancelled").map((o) => o.id)])));
      setOrders(list.filter((o) => !hidden.includes(o.id)));
      // Remember which products were removed by an admin, for the "Listing removed" tag
      getProductsForShop(shop.id).then((ps) => setRemovedIds(ps.filter((p) => p.status === "removed").map((p) => p.id)));
      save(`seen-order-ids:${shop.id}`, list.map((o) => o.id)); // clears the "new order" alert on the overview
    });
    getUsers().then(setBuyers);
  }
  useEffect(refresh, [user]);

  // Unfinished order with an item an admin removed: show a tag so the seller knows
  // Only for orders that aren't finished yet
  const removedTag = (o: Order) =>
    (o.status === "Pending" || o.status === "Confirmed" || o.status === "Ready for Pickup") &&
    o.items.some((i) => removedIds.includes(i.productId)) && <div className="pt-1"><Badge variant="destructive">Listing removed</Badge></div>;

  // Move an order to its next status, then reload
  async function move(order: Order, to: OrderStatus) {
    // Suspended sellers can only cancel (so a seller under review can't mark orders as done)
    if (user?.suspended && to !== "Cancelled") {
      toast.error("Your account is suspended, so you can only decline or cancel orders.");
      return;
    }
    await updateOrderStatus(order.id, to);
    toast.success(`Order #${order.id} is now ${to}.`);
    refresh();
  }

  // The buttons for one order (Accept / Mark as ready / Complete, Decline or Cancel before it's completed, and Report buyer).
  // Used in both the phone cards and the desktop table.
  // (in the table the buttons stay on one line; on phone cards they can wrap)
  const actions = (o: Order, wrap = true) => (
    <div className={wrap ? "flex flex-wrap gap-2" : "flex gap-2"}>
      {/* Main button: moves the order one step forward (e.g. Accept -> Confirmed).
          Hidden while suspended: a seller under review can only decline or cancel, so they can't
          mark orders as completed without delivering. Buyers still get cancelled and refunded. */}
      {nextStep[o.status] && !user?.suspended && <Button size="sm" onClick={() => move(o, nextStep[o.status]!.to)}>{nextStep[o.status]!.label}</Button>}
      {/* Decline (or Cancel once it's ready, e.g. the buyer never showed up): any time before it's Completed.
          The warning mentions a refund if the buyer paid by GCash/Maya */}
      {(o.status === "Pending" || o.status === "Confirmed" || o.status === "Ready for Pickup") && (
        <ConfirmButton
          title={`${o.status === "Ready for Pickup" ? "Cancel" : "Decline"} order #${o.id}?`}
          description={(o.status === "Ready for Pickup" ? "Use this if the buyer didn't show up or the meet-up fell through. " : "")
            + "The buyer will see it as cancelled, and the items go back into stock."
            + (o.paymentMethod === "cash" ? "" : ` If they already paid by ${o.paymentMethod === "gcash" ? "GCash" : "Maya"}, send the ₱${o.total.toLocaleString()} back to them.`)}
          confirmLabel={o.status === "Ready for Pickup" ? "Cancel order" : "Decline order"}
          onConfirm={() => move(o, "Cancelled")}
        >
          <Button size="sm" variant="outline">{o.status === "Ready for Pickup" ? "Cancel" : "Decline"}</Button>
        </ConfirmButton>
      )}
      {/* Report buyer: for any order, e.g. a no-show, fake proof of payment, or a rude buyer. The order number is added to the report */}
      <ReportButton type="buyer" id={o.buyerId} name={buyers.find((b) => b.id === o.buyerId)?.name ?? "this buyer"} context={`Order #${o.id}`} className="text-muted-foreground" />
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <h1 className="font-display text-3xl font-bold">Orders</h1>
      {/* Suspended sellers: their shop is hidden, and they can only decline or cancel the orders they have */}
      <SuspendedAlert blocked="take new orders or move orders forward" note="Your shop is hidden from buyers. You can still decline or cancel the orders below, and please refund anyone who paid by GCash or Maya." />

      {/* No orders: message. Otherwise: cards on phones and a table on big screens (same data, two layouts) */}
      {orders.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader><EmptyTitle>No orders yet</EmptyTitle><EmptyDescription>New orders from buyers will show up here.</EmptyDescription></EmptyHeader>
        </Empty>
      ) : (
        <>
        {/* Phones and tablets: one card per order */}
        <ul className="flex flex-col gap-3 lg:hidden">
          {orders.map((o) => {
            // Find this order's buyer
            const buyer = buyers.find((b) => b.id === o.buyerId);
            return (
              <li key={o.id} className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
                {/* Order number, total, buyer's name and phone, and the status badge */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-medium">#{o.id} <span className="font-normal text-muted-foreground">· ₱{o.total.toLocaleString()}</span></p>
                    {removedTag(o)}
                    <p className="text-sm">{buyer?.name ?? "Buyer"} <span className="text-muted-foreground">· {buyer?.contactNumber}</span></p>
                  </div>
                  <OrderStatusBadge status={o.status} />
                </div>
                {/* What they ordered, plus the buyer's note */}
                <div className="text-sm">
                  {o.items.map((i) => <div key={i.productId + (i.variant ?? "")}>{i.quantity} × {i.name}{i.variant && ` (${i.variant})`}</div>)}
                  {o.notes && <div className="mt-1 text-xs text-muted-foreground">Note: {o.notes}</div>}
                </div>
                {/* Pickup place and time, and the payment method (with "View proof" for GCash/Maya) */}
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-xs text-muted-foreground">Pickup</dt><dd>{o.pickupPoint}<div className="text-xs text-muted-foreground">{formatSchedule(o.schedule)}</div></dd></div>
                  <div><dt className="text-xs text-muted-foreground">Payment</dt><dd>{paymentLabel[o.paymentMethod]}{o.proofOfPayment && <div><ProofDialog src={o.proofOfPayment} orderId={o.id} /></div>}</dd></div>
                </dl>
                {/* Accept / Mark as ready / Complete / Decline */}
                {actions(o)}
              </li>
            );
          })}
        </ul>

        {/* Laptops and desktops: a table */}
        <div className="hidden overflow-x-auto rounded-2xl border bg-card lg:block">
          <Table>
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
                    <TableCell className="font-medium">#{o.id}<div className="text-xs text-muted-foreground">₱{o.total.toLocaleString()}</div>{removedTag(o)}</TableCell>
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
                    <TableCell>{actions(o, false)}</TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
        </>
      )}
    </div>
  );
}
