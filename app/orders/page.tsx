// My orders: every order the buyer placed, newest first, with a progress tracker.
"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { CalendarClock, MapPin, Package, Wallet } from "lucide-react";
import { getOrdersForBuyer, getShops, updateOrderStatus } from "@/lib/api";
import { markBuyerOrdersSeen } from "@/lib/notifications";
import { ConfirmButton } from "@/components/confirm-button";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import { formatSchedule } from "@/lib/format";
import { load, save } from "@/lib/storage";
import type { Order, OrderStatus, Shop } from "@/lib/types";

// The stages shown in the progress tracker (Cancelled isn't a step)
const steps: OrderStatus[] = ["Pending", "Confirmed", "Ready for Pickup", "Completed"];

// How each payment method is written
const paymentLabel = { cash: "cash", gcash: "GCash", maya: "Maya" } as const;

// The buyer's "My orders" page (/orders)
export default function OrdersPage() {
  // ready = done checking the login; orders = this buyer's orders; shops = for showing shop names
  const { user, ready } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);

  // Cancelled orders show only once: the first time you open My orders after an order is cancelled,
  // so you see what happened. Their ids are then saved on this browser, and the next time you open
  // My orders they're hidden. (The order isn't deleted: the seller and admin still see it.)
  // hiddenRef = the cancelled orders that were already shown on an earlier visit, read once when the page opens.
  const hiddenRef = useRef<string[] | null>(null);

  // Load this buyer's orders (newest first) and the shop names
  function refresh() {
    if (!user) return;
    const key = `hidden-cancelled:${user.id}`;
    getOrdersForBuyer(user.id).then((list) => {
      if (hiddenRef.current === null) hiddenRef.current = load<string[]>(key, []);
      const hidden = hiddenRef.current;
      // Remember every cancelled order shown now, so it's gone on the next visit
      const cancelled = list.filter((o) => o.status === "Cancelled").map((o) => o.id);
      save(key, Array.from(new Set([...hidden, ...cancelled])));
      setOrders(list.filter((o) => !hidden.includes(o.id)).sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      markBuyerOrdersSeen(user.id, list); // clears the badge on "My orders"
    });
    getShops().then(setShops);
  }
  // Run refresh when the page opens and whenever the logged-in user changes
  useEffect(refresh, [user]);

  // Buyer cancels a Pending order (the stock goes back to the seller)
  async function cancel(o: Order) {
    await updateOrderStatus(o.id, "Cancelled");
    toast.success(`Order #${o.id} cancelled.`);
    refresh();
  }

  // Not logged in: ask them to log in
  if (ready && !user) {
    return (
      <Empty>
        <EmptyHeader><EmptyTitle>Log in to see your orders</EmptyTitle></EmptyHeader>
        <EmptyContent><Button asChild><Link href="/login">Log in</Link></Button></EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-4xl font-bold">My orders</h1>
      {/* No orders yet: friendly message. Otherwise: one card per order */}
      {orders.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Package /></EmptyMedia>
            <EmptyTitle>No orders yet</EmptyTitle>
            <EmptyDescription>When you check out, your orders and their pickup status show up here.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent><Button asChild><Link href="/products">Start shopping</Link></Button></EmptyContent>
        </Empty>
      ) : (
        <div className="stagger flex flex-col gap-4">
          {orders.map((o) => {
            // How far along this order is (0 = Pending ... 3 = Completed)
            const at = steps.indexOf(o.status);
            return (
              <Card key={o.id}>
                {/* Shop name, order number, date and status */}
                <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
                  <div>
                    <CardTitle className="font-display">{shops.find((s) => s.id === o.shopId)?.name ?? "Shop"}</CardTitle>
                    {/* Order number and the date it was placed, e.g. "Nov 24, 2026" */}
                    <CardDescription>Order #{o.id} · {new Date(o.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}</CardDescription>
                  </div>
                  <OrderStatusBadge status={o.status} />
                </CardHeader>
                <CardContent className="flex flex-col gap-4">
                  {/* What was ordered */}
                  <ul className="text-sm">
                    {o.items.map((i) => (
                      <li key={i.productId + (i.variant ?? "")} className="flex justify-between gap-4">
                        {/* e.g. "2 × Ube Pandesal (Large)" and its line total */}
                        <span>{i.quantity} × {i.name}{i.variant && ` (${i.variant})`}</span>
                        <span className="tabular-nums">₱{(i.price * i.quantity).toLocaleString()}</span>
                      </li>
                    ))}
                  </ul>
                  {/* Pickup point and schedule side by side (they wrap onto two lines on small phones), total pushed to the right */}
                  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {o.pickupPoint}</span>
                    <span className="flex items-center gap-1.5"><CalendarClock className="size-4" /> {formatSchedule(o.schedule)}</span>
                    {/* ml-auto takes up the leftover space on its left, so the total sits at the far right */}
                    <span className="ml-auto font-semibold text-foreground tabular-nums">Total ₱{o.total.toLocaleString()}</span>
                  </div>
                  {/* Cancelled after paying by GCash or Maya: KampusMart doesn't hold the money, so the seller refunds it */}
                  {/* (() => { ... })() runs a small function right here so we can look up the shop first */}
                  {o.status === "Cancelled" && o.paymentMethod !== "cash" && (() => {
                    const shop = shops.find((s) => s.id === o.shopId);
                    return (
                      <Alert>
                        <Wallet />
                        <AlertTitle>Already paid? Ask the seller for a refund</AlertTitle>
                        <AlertDescription>
                          <p>
                            This order was cancelled. If you sent ₱{o.total.toLocaleString()} by {paymentLabel[o.paymentMethod]}, contact{" "}
                            {shop ? <Link href={`/shops/${shop.id}`} className="underline underline-offset-2">{shop.name}</Link> : "the seller"}
                            {/* tel: link: tapping the number on a phone starts a call */}
                            {shop?.contactNumber ? <> at <a href={`tel:${shop.contactNumber}`} className="tabular-nums underline underline-offset-2">{shop.contactNumber}</a></> : null}
                            {" "}to get your money back. KampusMart doesn&apos;t hold payments, so refunds come from the seller.
                          </p>
                        </AlertDescription>
                      </Alert>
                    );
                  })()}
                  {/* Buyers can cancel until the seller confirms */}
                  {o.status === "Pending" && (
                    // The warning text is different for cash and for GCash/Maya (paid already -> ask the seller for a refund)
                    <ConfirmButton title={`Cancel order #${o.id}?`} description={o.paymentMethod === "cash"
                      ? "The seller hasn't confirmed it yet, so you can still cancel. This can't be undone."
                      : `The seller hasn't confirmed it yet, so you can still cancel. If you already paid by ${paymentLabel[o.paymentMethod]}, contact the seller for a refund. This can't be undone.`} confirmLabel="Cancel order" onConfirm={() => cancel(o)}>
                      <Button variant="outline" size="sm" className="self-start">Cancel order</Button>
                    </ConfirmButton>
                  )}
                  {/* Progress tracker */}
                  {o.status !== "Cancelled" && (
                    <ol className="grid grid-cols-4 gap-1">
                      {steps.map((s, i) => (
                        <li key={s} className="flex flex-col gap-1.5">
                          {/* Each step's bar turns lagoon blue once the order reaches it (i <= at) */}
                          <span className={cn("h-1.5 rounded-full transition-colors duration-700", i <= at ? "bg-lagoon" : "bg-muted")} />
                          <span className={cn("text-[11px] leading-tight", i <= at ? "font-medium" : "text-muted-foreground")}>{s}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
