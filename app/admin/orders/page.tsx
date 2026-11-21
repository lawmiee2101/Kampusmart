// Admin: monitor every order and transaction on the site.
"use client";

import { useEffect, useState } from "react";
import { getAllOrders, getShops, getUsers } from "@/lib/api";
import { formatSchedule } from "@/lib/format";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { ProofDialog } from "@/components/proof-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Order, OrderStatus, Shop, User } from "@/lib/types";

// Choices for the status filter
const statuses: OrderStatus[] = ["Pending", "Confirmed", "Ready for Pickup", "Completed", "Cancelled"];
// How each payment method is written in the table
const paymentLabel = { cash: "Cash", gcash: "GCash", maya: "Maya" } as const;

// The admin's orders page (/admin/orders)
export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [status, setStatus] = useState("all");

  // Load all orders plus shop and user names
  useEffect(() => {
    getAllOrders().then(setOrders);
    getShops().then(setShops);
    getUsers().then(setUsers);
  }, []);

  // Orders matching the filter, and the completed sales among them
  const shown = status === "all" ? orders : orders.filter((o) => o.status === status);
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
          <SelectTrigger className="w-48" aria-label="Filter by status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {statuses.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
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
                  <p className="font-medium">#{o.id} <span className="font-normal text-muted-foreground">· {new Date(o.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}</span></p>
                  <p className="truncate text-sm">{users.find((u) => u.id === o.buyerId)?.name ?? "—"} <span className="text-muted-foreground">from</span> {shops.find((s) => s.id === o.shopId)?.name ?? "—"}</p>
                </div>
                <OrderStatusBadge status={o.status} />
              </div>
              <dl className="grid grid-cols-3 gap-3 text-sm">
                <div><dt className="text-xs text-muted-foreground">Pickup</dt><dd>{o.pickupPoint}<div className="text-xs text-muted-foreground">{formatSchedule(o.schedule)}</div></dd></div>
                <div><dt className="text-xs text-muted-foreground">Payment</dt><dd>{paymentLabel[o.paymentMethod]}{o.proofOfPayment && <div><ProofDialog src={o.proofOfPayment} orderId={o.id} /></div>}</dd></div>
                <div className="text-right"><dt className="text-xs text-muted-foreground">Total</dt><dd className="font-medium tabular-nums">₱{o.total.toLocaleString()}</dd></div>
              </dl>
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
                <TableHead>Pickup</TableHead><TableHead>Payment</TableHead><TableHead className="text-right">Total</TableHead><TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {/* One row per order */}
              {shown.map((o) => (
                <TableRow key={o.id} className="align-top">
                  <TableCell className="font-medium">#{o.id}</TableCell>
                  <TableCell>{new Date(o.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}</TableCell>
                  <TableCell>{users.find((u) => u.id === o.buyerId)?.name ?? "—"}</TableCell>
                  <TableCell>{shops.find((s) => s.id === o.shopId)?.name ?? "—"}</TableCell>
                  <TableCell className="whitespace-normal">{o.pickupPoint}<div className="text-xs text-muted-foreground">{formatSchedule(o.schedule)}</div></TableCell>
                  {/* Payment method, plus "View proof" if a screenshot was uploaded */}
                  <TableCell>{paymentLabel[o.paymentMethod]}{o.proofOfPayment && <div><ProofDialog src={o.proofOfPayment} orderId={o.id} /></div>}</TableCell>
                  <TableCell className="text-right tabular-nums">₱{o.total.toLocaleString()}</TableCell>
                  <TableCell><OrderStatusBadge status={o.status} /></TableCell>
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
