// Admin: monitor every order and transaction on the site.
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getAllOrders, getAllProducts, getShops, getUsers, updateOrderStatus } from "@/lib/api";
import { formatSchedule } from "@/lib/format";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { ProofDialog } from "@/components/proof-dialog";
import { ConfirmButton } from "@/components/confirm-button";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Order, OrderStatus, Shop, User } from "@/lib/types";

// Choices for the status filter
const statuses: OrderStatus[] = ["Pending", "Confirmed", "Ready for Pickup", "Completed", "Cancelled"];
// How each payment method is written in the table
const paymentLabel = { cash: "Cash", gcash: "GCash", maya: "Maya" } as const;
// Orders that aren't finished yet (the only ones an admin can still cancel)
const isOpen = (o: Order) => o.status === "Pending" || o.status === "Confirmed" || o.status === "Ready for Pickup";

// The admin's orders page (/admin/orders)
export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  // The status filter ("all" = no filter)
  const [status, setStatus] = useState("all");
  const [removedIds, setRemovedIds] = useState<string[]>([]); // products an admin took down

  // Load all orders plus shop and user names, and which products were removed
  function refresh() {
    getAllOrders().then(setOrders);
    getShops().then(setShops);
    getUsers().then(setUsers);
    getAllProducts().then((list) => setRemovedIds(list.filter((p) => p.status === "removed").map((p) => p.id)));
  }
  // Load when the page opens
  useEffect(refresh, []);

  // true if an unfinished order has an item whose listing was removed
  const hasRemovedListing = (o: Order) => isOpen(o) && o.items.some((i) => removedIds.includes(i.productId));

  // Cancel an order (puts the stock back), then reload
  async function cancel(o: Order) {
    try {
      await updateOrderStatus(o.id, "Cancelled");
      toast.success(`Order #${o.id} is cancelled.`);
      refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't cancel the order.");
    }
  }

  // "Cancel" button with an "Are you sure?" pop-up, only for unfinished orders
  const cancelButton = (o: Order) => isOpen(o) && (
    <ConfirmButton
      title={`Cancel order #${o.id}?`}
      // Cash orders get a simple warning; GCash/Maya ones explain that the seller has to refund the buyer
      description={o.paymentMethod === "cash"
        ? "The buyer and seller will see it as Cancelled, and the items go back into stock. Use this for scams or items that aren't allowed."
        : `The buyer paid ₱${o.total.toLocaleString()} by ${paymentLabel[o.paymentMethod]}. KampusMart can't refund it, so the seller has to send it back directly. The buyer will see a message telling them to contact the seller.`}
      confirmLabel="Cancel order"
      onConfirm={() => cancel(o)}
    >
      <Button size="sm" variant="outline">Cancel order</Button>
    </ConfirmButton>
  );

  // Small tag that warns the order has a removed listing in it
  const removedTag = (o: Order) => hasRemovedListing(o) && <Badge variant="destructive">Listing removed</Badge>;

  // Orders matching the filter, and the completed sales among them
  // "All" = every order except cancelled ones (they're finished and only clutter the list).
  // Cancelled orders are never deleted: pick "Cancelled" in the filter to look one up, e.g. for a refund question.
  const shown = status === "all" ? orders.filter((o) => o.status !== "Cancelled") : orders.filter((o) => o.status === status);
  const total = shown.filter((o) => o.status === "Completed").reduce((n, o) => n + o.total, 0);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Orders</h1>
          <p className="text-muted-foreground">{shown.length} order{shown.length === 1 ? "" : "s"} · ₱{total.toLocaleString()} completed</p>
        </div>
        {/* Filter by status */}
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-52" aria-label="Filter by status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All (except cancelled)</SelectItem>
            {statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      {/* No orders for this filter: message. Otherwise: cards on phones and a table on big screens */}
      {shown.length === 0 ? (
        <Empty className="border border-dashed"><EmptyHeader><EmptyTitle>No orders</EmptyTitle></EmptyHeader></Empty>
      ) : (
        <>
        {/* Phones and tablets: one card per order */}
        <ul className="flex flex-col gap-3 lg:hidden">
          {shown.map((o) => (
            <li key={o.id} className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {/* Order number and date, the "Listing removed" tag if needed, buyer and shop names */}
                  <p className="font-medium">#{o.id} <span className="font-normal text-muted-foreground">· {new Date(o.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}</span></p>
                  {hasRemovedListing(o) && <div className="pt-1">{removedTag(o)}</div>}
                  <p className="truncate text-sm">{users.find((u) => u.id === o.buyerId)?.name ?? "—"} <span className="text-muted-foreground">from</span> {shops.find((s) => s.id === o.shopId)?.name ?? "—"}</p>
                </div>
                <OrderStatusBadge status={o.status} />
              </div>
              {/* Pickup, payment (with "View proof") and total in three columns */}
              <dl className="grid grid-cols-3 gap-3 text-sm">
                <div><dt className="text-xs text-muted-foreground">Pickup</dt><dd>{o.pickupPoint}<div className="text-xs text-muted-foreground">{formatSchedule(o.schedule)}</div></dd></div>
                <div><dt className="text-xs text-muted-foreground">Payment</dt><dd>{paymentLabel[o.paymentMethod]}{o.proofOfPayment && <div><ProofDialog src={o.proofOfPayment} orderId={o.id} /></div>}</dd></div>
                <div className="text-right"><dt className="text-xs text-muted-foreground">Total</dt><dd className="font-medium tabular-nums">₱{o.total.toLocaleString()}</dd></div>
              </dl>
              {/* Cancel button, only for unfinished orders */}
              {isOpen(o) && <div>{cancelButton(o)}</div>}
            </li>
          ))}
        </ul>

        {/* Laptops and desktops: a table */}
        <div className="hidden overflow-x-auto rounded-2xl border bg-card lg:block">
          <Table>
            {/* Column titles */}
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead><TableHead>Date</TableHead><TableHead>Buyer</TableHead><TableHead>Shop</TableHead>
                <TableHead>Pickup</TableHead><TableHead>Payment</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Status</TableHead><TableHead className="sr-only">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* One row per order */}
              {shown.map((o) => (
                <TableRow key={o.id} className="align-top">
                  {/* Order number (+ removed tag), date, buyer, shop and pickup */}
                  <TableCell className="font-medium">#{o.id}{hasRemovedListing(o) && <div className="pt-1">{removedTag(o)}</div>}</TableCell>
                  <TableCell>{new Date(o.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}</TableCell>
                  <TableCell>{users.find((u) => u.id === o.buyerId)?.name ?? "—"}</TableCell>
                  <TableCell>{shops.find((s) => s.id === o.shopId)?.name ?? "—"}</TableCell>
                  <TableCell className="whitespace-normal">{o.pickupPoint}<div className="text-xs text-muted-foreground">{formatSchedule(o.schedule)}</div></TableCell>
                  {/* Payment method, plus "View proof" if a screenshot was uploaded */}
                  <TableCell>{paymentLabel[o.paymentMethod]}{o.proofOfPayment && <div><ProofDialog src={o.proofOfPayment} orderId={o.id} /></div>}</TableCell>
                  <TableCell className="text-right tabular-nums">₱{o.total.toLocaleString()}</TableCell>
                  <TableCell><OrderStatusBadge status={o.status} /></TableCell>
                  <TableCell className="text-right">{cancelButton(o)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
        </>
      )}
    </div>
  );
}
