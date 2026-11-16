// Wishlist: product ids the buyer hearted, saved in localStorage.
// useWishlist() keeps every heart button and the wishlist page in sync.
"use client";

import { useEffect, useState } from "react";
import { load, save } from "./storage";

const EVENT = "km:wishlist"; // tells other components on the page the list changed

export function useWishlist() {
  const [ids, setIds] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => setIds(load<string[]>("wishlist", []));
    sync();
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);

  function toggle(productId: string) {
    const current = load<string[]>("wishlist", []);
    const next = current.includes(productId) ? current.filter((x) => x !== productId) : [...current, productId];
    save("wishlist", next);
    window.dispatchEvent(new Event(EVENT));
    return next.includes(productId); // true = now saved
  }

  return { ids, has: (id: string) => ids.includes(id), toggle };
}
