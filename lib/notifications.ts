// Navbar badges:
// - buyers: how many of their orders changed status since they last opened "My orders"
// - sellers: how many new (pending) orders they haven't opened yet
"use client";

import { useEffect, useState } from "react";
import { getOrdersForBuyer, getOrdersForShop, getShopByOwner } from "./api";
import { load, save } from "./storage";
import type { Order, User } from "./types";

// orderId -> the status the buyer last saw
type Seen = Record<string, Order["status"]>;

// Call on the "My orders" page: remembers the status of every order the buyer has now seen.
export function markBuyerOrdersSeen(userId: string, orders: Order[]) {
  const seen = Object.fromEntries(orders.map((o) => [o.id, o.status]));
  save(`seen-status:${userId}`, seen);
}

// Counts the badges for the navbar (buyer updates + new seller orders)
export function useOrderAlerts(user: User | null) {
  const [buyerUpdates, setBuyerUpdates] = useState(0);
  const [sellerNew, setSellerNew] = useState(0);

  // Runs whenever the logged-in user changes; does nothing when nobody is logged in
  useEffect(() => {
    if (!user) return;
    // Set to true when the page closes, so a late answer doesn't update a badge that's gone
    let cancelled = false;
    // Recount the badges
    const refresh = () => {
      // Buyers: load their orders and compare each status with the one they last saw
      getOrdersForBuyer(user.id).then((orders) => {
        const seen = load<Seen>(`seen-status:${user.id}`, {});
        // A brand-new order you just placed isn't news; a status change is.
        const changed = orders.filter((o) => (seen[o.id] ? seen[o.id] !== o.status : o.status !== "Pending")).length;
        if (!cancelled) setBuyerUpdates(changed);
      });
      // Sellers: count Pending orders they haven't opened yet
      if (user.role === "seller") {
        getShopByOwner(user.id).then(async (shop) => {
          if (!shop) return;
          const seenIds = load<string[]>(`seen-order-ids:${shop.id}`, []);
          const fresh = (await getOrdersForShop(shop.id)).filter((o) => o.status === "Pending" && !seenIds.includes(o.id)).length;
          if (!cancelled) setSellerNew(fresh);
        });
      }
    };
    // Count now, and again whenever data changes
    refresh();
    window.addEventListener("km:data", refresh);
    window.addEventListener("storage", refresh); // changes made in another tab
    // Clean up: stop listening when the navbar closes or the user changes
    return () => { cancelled = true; window.removeEventListener("km:data", refresh); window.removeEventListener("storage", refresh); };
  }, [user]);

  // Nobody logged in: no badges (computed here instead of resetting state in the effect)
  return user ? { buyerUpdates, sellerNew: user.role === "seller" ? sellerNew : 0 } : { buyerUpdates: 0, sellerNew: 0 };
}
