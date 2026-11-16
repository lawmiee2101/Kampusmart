// The shopping cart, shared by the navbar (item count), cart page and checkout.
// Saved in localStorage so the cart survives a page refresh.
"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { load, save } from "./storage";
import type { CartItem } from "./types";

// What every page can get from useCart().
type Cart = {
  items: CartItem[];
  count: number;   // total number of items, for the navbar badge
  add: (item: CartItem) => void;
  updateQuantity: (productId: string, quantity: number, variant?: string) => void;
  remove: (productId: string, variant?: string) => void;
  clear: () => void;
};

const CartContext = createContext<Cart | null>(null);

// Wrap the app in this (in app/layout.tsx) so every page can use the cart.
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  // 1. When the site opens, load the saved cart.
  //    Also follow changes made in another tab of the same browser.
  useEffect(() => {
    const restore = () => { setItems(load<CartItem[]>("cart", [])); setLoaded(true); };
    restore();
    const onStorage = (e: StorageEvent) => { if (e.key === "km:cart") restore(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  // 2. Every time the cart changes, save it (only after step 1, so we don't save an empty cart over it).
  useEffect(() => { if (loaded) save("cart", items); }, [items, loaded]);

  // Add a product. If the same product and variant is already there, increase its quantity instead.
  const add = (item: CartItem) =>
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === item.productId && i.variant === item.variant);
      return existing
        ? prev.map((i) => (i === existing ? { ...i, quantity: i.quantity + item.quantity } : i))
        : [...prev, item];
    });

  // Change how many of one product.
  // (A product can be in the cart twice with different options, so match the option too.)
  const same = (i: CartItem, productId: string, variant?: string) => i.productId === productId && i.variant === variant;
  const updateQuantity = (productId: string, quantity: number, variant?: string) =>
    setItems((prev) => prev.map((i) => (same(i, productId, variant) ? { ...i, quantity } : i)));

  // Take a product out of the cart.
  const remove = (productId: string, variant?: string) => setItems((prev) => prev.filter((i) => !same(i, productId, variant)));

  // Empty the cart (after placing an order).
  const clear = () => setItems([]);

  // Add up all quantities for the badge.
  const count = items.reduce((n, i) => n + i.quantity, 0);

  return (
    <CartContext.Provider value={{ items, count, add, updateQuantity, remove, clear }}>
      {children}
    </CartContext.Provider>
  );
}

// The hook pages use: const { items, add, count } = useCart();
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be inside CartProvider");
  return ctx;
}