// Wishlist: product ids the buyer hearted, saved in localStorage.
// useWishlist() keeps every heart button and the wishlist page in sync.
"use client";

import { useEffect, useState } from "react";
import { load, save } from "./storage";
import { useAuth } from "./auth-context";

const EVENT = "km:wishlist"; // tells other components on the page the list changed

export function useWishlist() {
  // Each account has its own wishlist
  const { user } = useAuth();
  const key = user ? `wishlist:${user.id}` : null;
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setIds(key ? load<string[]>(key, []) : []);
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, [key]);

  function toggle(productId: string) {
    if (!key) return false; // logged out (buttons ask to log in first anyway)
    const current = load<string[]>(key, []);
    const next = current.includes(productId) ? current.filter((x) => x !== productId) : [...current, productId];
    save(key, next);
    window.dispatchEvent(new Event(EVENT));
    return next.includes(productId); // true = now saved
  }

  return { ids, has: (id: string) => ids.includes(id), toggle };
}
