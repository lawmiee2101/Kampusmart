// Cart: items grouped by shop, quantity controls, total and checkout button.
"use client";

import { cn } from "@/lib/utils";
import { stockText } from "@/lib/format";
import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { getProduct, getShops, getPausedShopIds } from "@/lib/api";
import { useCart } from "@/lib/cart-context";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty";
import type { Product, Shop } from "@/lib/types";

// The cart page (/cart)
export default function CartPage() {
  const { items, updateQuantity, remove } = useCart();
  // Full product and shop details (the cart itself only stores ids and quantities)
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  // Shops paused because their seller is suspended (their items can't be ordered)
  const [paused, setPaused] = useState<string[]>([]);
  // Can this cart item still be ordered? Not if the seller removed it or their shop is paused
  const isAvailable = (p: Product) => p.status === "approved" && !paused.includes(p.shopId);

  // Load the full details of every product in the cart
  useEffect(() => {
    // Ask for every product at the same time; drop any that no longer exist
    Promise.all(items.map((i) => getProduct(i.productId))).then((list) =>
      setProducts(list.filter((p): p is Product => !!p))
    );
    // Shop names for the card headings
    getShops().then(setShops);
    getPausedShopIds().then(setPaused);
  }, [items]);

  // Empty cart: point the buyer back to the shop
  if (items.length === 0) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon"><ShoppingBag /></EmptyMedia>
          <EmptyTitle>Your cart is empty</EmptyTitle>
          <EmptyDescription>Find something from a student shop.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><Button asChild><Link href="/products">Browse products</Link></Button></EmptyContent>
      </Empty>
    );
  }

  // Match each cart line with its product
  const lines = items
    // Lines whose product couldn't be found (deleted) are skipped
    .map((item) => ({ item, product: products.find((p) => p.id === item.productId) }))
    .filter((l): l is { item: typeof l.item; product: Product } => !!l.product);

  // Group lines by shop (each shop becomes its own order)
  // new Set removes duplicates, so each shop appears once
  const shopIds = [...new Set(lines.map((l) => l.product.shopId))];

  // Grand total
  // price x quantity for every line, added up
  // Removed items are crossed out and left out of the total
  const total = lines.reduce((sum, l) => sum + (isAvailable(l.product) ? l.product.price * l.item.quantity : 0), 0);
  // Total number of items
  const count = lines.reduce((n, l) => n + l.item.quantity, 0);

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-3xl font-bold md:text-4xl">Cart</h1>

        {/* One card per shop */}
        {shopIds.map((shopId) => (
          <Card key={shopId}>
            {/* Shop name at the top of its card */}
            <CardHeader>
              <CardTitle className="font-display">
                <Link href={`/shops/${shopId}`} className="hover:text-primary">{shops.find((s) => s.id === shopId)?.name}</Link>
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col divide-y">
              {/* One row per item from this shop */}
              {lines.filter((l) => l.product.shopId === shopId).map(({ item, product }) => {
                // Removed by the seller: the row is greyed out and only the trash button is left
                const unavailable = product.status !== "approved" || paused.includes(product.shopId);
                return (
                <div key={product.id + (item.variant ?? "")} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4 first:pt-0 last:pb-0">
                  {/* Small photo */}
                  <Link href={`/products/${product.id}`} className={cn("relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted", unavailable && "opacity-50 grayscale")}>
                    <Image src={product.photos[0]} alt={product.name} fill sizes="64px" className="object-cover" />
                  </Link>
                  {/* Name, option and price each */}
                  <div className={cn("flex min-w-0 flex-1 flex-col", unavailable && "opacity-50")}>
                    <Link href={`/products/${product.id}`} className="truncate font-medium hover:text-primary">{product.name}</Link>
                    {item.variant && <span className="text-sm text-muted-foreground">{item.variant}</span>}
                    <span className="text-sm tabular-nums">₱{product.price.toLocaleString()} each</span>
                  </div>

                  <div className="flex w-full items-center justify-between gap-3 sm:w-auto">
                    {/* Quantity: never below 1 or above the stock (hidden for removed items) */}
                    <div className={cn("flex items-center rounded-lg border", unavailable && "invisible")}>
                      {/* Minus button: lowers the quantity by 1 (disabled at 1) */}
                      <Button size="icon" variant="ghost" aria-label="Less" disabled={item.quantity <= 1}
                        onClick={() => updateQuantity(product.id, Math.max(1, item.quantity - 1), item.variant)}><Minus /></Button>
                      <span className="w-8 text-center tabular-nums">{item.quantity}</span>
                      {/* Plus button: raises it by 1 (disabled at the stock limit) */}
                      <Button size="icon" variant="ghost" aria-label="More" disabled={item.quantity >= product.stock}
                        onClick={() => updateQuantity(product.id, Math.min(product.stock, item.quantity + 1), item.variant)}><Plus /></Button>
                    </div>
                    {/* Line total and remove button */}
                    <span className={cn("w-20 text-right font-semibold tabular-nums", unavailable && "text-muted-foreground line-through")}>₱{(product.price * item.quantity).toLocaleString()}</span>
                    {/* Trash button: removes this line (the label says which option, for screen readers) */}
                    <Button size="icon" variant="ghost" aria-label={`Remove ${product.name}${item.variant ? ` (${item.variant})` : ""}`} onClick={() => remove(product.id, item.variant)}>
                      <Trash2 />
                    </Button>
                  </div>
                  {/* Warning if the seller's stock dropped below what's in the cart */}
                  {/* The seller removed it (or it's no longer approved): it can't be ordered anymore */}
                  {unavailable ? (
                    <p className="w-full text-sm text-destructive">{paused.includes(product.shopId) ? "This shop is paused right now." : "No longer available."} Remove it to check out.</p>
                  ) : item.quantity > product.stock && (
                    // Someone else bought it first: sold out, or fewer left than this cart wants
                    <p className="w-full text-sm text-destructive">{product.stock === 0
                      ? `${stockText(product.category, 0)}. Someone else got the last one. Remove it to check out.`
                      : `Only ${stockText(product.category, product.stock)}. Lower the quantity to check out.`}</p>
                  )}
                </div>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Total and checkout (sticks beside the list on wide screens) */}
      <Card className="lg:sticky lg:top-24">
        <CardHeader><CardTitle className="font-display">Summary</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-4">
          {/* e.g. "3 items from 2 shops" */}
          <div className="flex justify-between text-sm"><span className="text-muted-foreground">{count} item{count === 1 ? "" : "s"} from {shopIds.length} shop{shopIds.length === 1 ? "" : "s"}</span></div>
          <div className="flex items-baseline justify-between border-t pt-4">
            <span className="font-medium">Total</span>
            <span className="font-display text-2xl font-bold tabular-nums">₱{total.toLocaleString()}</span>
          </div>
          {/* Reminder that every shop is a separate order */}
          {shopIds.length > 1 && <p className="text-xs text-muted-foreground">Each shop gets its own order and pickup.</p>}
          {/* Go to checkout */}
          {/* Locked while the cart has an item that was removed by its seller */}
          {/* ...or while an item has less stock left than the cart wants (someone bought it first) */}
          {lines.some((l) => !isAvailable(l.product))
            ? <Button size="lg" disabled>Remove unavailable items first</Button>
            : lines.some((l) => l.item.quantity > l.product.stock)
            ? <Button size="lg" disabled>Fix quantities first</Button>
            : <Button size="lg" asChild><Link href="/checkout">Proceed to checkout</Link></Button>}
        </CardContent>
      </Card>
    </div>
  );
}
