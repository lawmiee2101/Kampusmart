// Seller's products: add, edit, change stock, remove.
"use client";

import { isService, stockText } from "@/lib/format";
import { useEffect, useState } from "react";
import Image from "next/image";
import { Minus, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getOrdersForShop, getProductsForShop, getShopByOwner, removeProduct, saveProduct } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { SuspendedAlert } from "@/components/suspended-alert";
import { ProductForm } from "@/components/product-form";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Order, Product, Shop } from "@/lib/types";

// How each product status is written for the seller
const statusLabel = { approved: "Live", pending: "Waiting for review", removed: "Removed" } as const;

// The seller's products page (/seller/products)
export default function SellerProductsPage() {
  const { user } = useAuth();
  // Suspended sellers can see their products but can't add or edit them
  const suspended = !!user?.suspended;
  const [shop, setShop] = useState<Shop>();
  const [products, setProducts] = useState<Product[]>([]);
  // The shop's orders, to warn before removing a product that open orders still include
  const [orders, setOrders] = useState<Order[]>([]);
  // Which product the form is open for: a product (edit), "new" (add) or null (closed)
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  // Load this seller's products (not the removed ones), newest first
  function refresh() {
    if (!user) return;
    getShopByOwner(user.id).then(async (s) => {
      setShop(s);
      // Removed products are hidden here; newest first
      if (s) setProducts((await getProductsForShop(s.id)).filter((p) => p.status !== "removed").sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
      if (s) setOrders(await getOrdersForShop(s.id));
    });
  }
  // Load when the page opens (and again if the user changes)
  useEffect(refresh, [user]);

  // The + / - stock buttons (stock never goes below 0)
  async function changeStock(p: Product, by: number) {
    const stock = Math.max(0, p.stock + by);
    // Save the new stock, then update just that row on screen (no full reload needed)
    await saveProduct({ ...p, stock });
    setProducts((list) => list.map((x) => (x.id === p.id ? { ...x, stock } : x)));
  }

  // Remove a product (it's hidden, not deleted, so old orders still work)
  // The Remove pop-up's message. If open orders still include this product, it says how many
  // and that they stay in Orders to finish or decline (removing only stops new orders).
  function removeWarning(p: Product) {
    const open = orders.filter((o) => (o.status === "Pending" || o.status === "Confirmed" || o.status === "Ready for Pickup") && o.items.some((i) => i.productId === p.id)).length;
    if (open === 0) return "Buyers won't see it anymore. Past orders keep their details.";
    return `${open} open ${open === 1 ? "order includes" : "orders include"} this item. Removing it only stops new orders: ${open === 1 ? "that order stays" : "those stay"} in Orders for you to finish or decline, with the price the buyer saw.`;
  }

  async function remove(p: Product) {
    await removeProduct(p.id);
    toast.success(`${p.name} removed.`);
    refresh();
  }

  // Still loading
  if (!shop) return <p className="text-muted-foreground">Loading your shop...</p>;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Products</h1>
          <p className="text-muted-foreground">{products.length} product{products.length === 1 ? "" : "s"} in {shop.name}</p>
        </div>
        {/* Opens the empty form */}
        <Button onClick={() => setEditing("new")} disabled={suspended}><Plus data-icon="inline-start" /> Add product</Button>
      </div>
      <SuspendedAlert blocked="add or edit products" note="Your shop is hidden from buyers until it's lifted. You can still decline or cancel the orders you already have in Orders." />

      {/* No products yet: message. Otherwise: one row per product */}
      {products.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader><EmptyTitle>No products yet</EmptyTitle><EmptyDescription>Add your first product to start selling.</EmptyDescription></EmptyHeader>
          <EmptyContent><Button onClick={() => setEditing("new")} disabled={suspended}>Add product</Button></EmptyContent>
        </Empty>
      ) : (
        <ul className="flex flex-col divide-y rounded-2xl border bg-card">
          {products.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
              {/* Small photo (uploaded photos are data URLs, which next/image can't optimize, so unoptimized) */}
              <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                <Image src={p.photos[0]} alt="" fill sizes="64px" className="object-cover" unoptimized={p.photos[0]?.startsWith("data:")} />
              </div>
              {/* Name, price, category, status and low-stock badges.
                  On phones it takes the whole row, so the buttons drop to the next line. */}
              <div className="flex min-w-0 flex-1 basis-[calc(100%-5rem)] flex-col gap-1 sm:basis-0">
                <span className="truncate font-medium">{p.name}</span>
                <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <span className="tabular-nums">₱{p.price.toLocaleString()}</span> · {p.category}
                  {/* Live / Waiting for review */}
                  <Badge variant={p.status === "approved" ? "secondary" : "outline"}>{statusLabel[p.status]}</Badge>
                  {/* Red "Sold out" at 0, marigold "Low stock" at 1 to 5 */}
                  {p.stock <= 5 && <Badge className={p.stock === 0 ? "bg-destructive text-white" : "bg-accent text-accent-foreground"}>{p.stock === 0 ? stockText(p.category, 0) : isService(p.category) ? "Few slots" : "Low stock"}</Badge>}
                </span>
              </div>
              {/* Buttons on the right (on phones they sit under the name, lined up with it) */}
              <div className="ml-20 flex items-center gap-2 sm:ml-0">
                {/* Stock stepper */}
                <div className="flex items-center rounded-lg border" aria-label={`${isService(p.category) ? "Open slots" : "Stock"} for ${p.name}`}>
                  <Button size="icon" variant="ghost" aria-label={isService(p.category) ? "One less slot" : "One less in stock"} disabled={p.stock === 0 || suspended} onClick={() => changeStock(p, -1)}><Minus /></Button>
                  <span className="w-10 text-center tabular-nums">{p.stock}</span>
                  <Button size="icon" variant="ghost" aria-label={isService(p.category) ? "One more slot" : "One more in stock"} disabled={suspended} onClick={() => changeStock(p, 1)}><Plus /></Button>
                </div>
                {/* Edit and remove buttons */}
                <Button size="icon" variant="ghost" aria-label={`Edit ${p.name}`} onClick={() => setEditing(p)} disabled={suspended}><Pencil /></Button>
                {/* Asks "Remove ...?" before removing */}
                <ConfirmButton title={`Remove "${p.name}"?`} description={removeWarning(p)} confirmLabel="Remove" onConfirm={() => remove(p)}>
                  <Button size="icon" variant="ghost" aria-label={`Remove ${p.name}`} disabled={suspended}><Trash2 /></Button>
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* The add/edit pop-up (key makes it start fresh for each product) */}
      {editing && (
        // Closing the pop-up sets editing back to null; saving reloads the list
        <ProductForm key={editing === "new" ? "new" : editing.id} shopId={shop.id} product={editing === "new" ? undefined : editing}
          open onOpenChange={(v) => !v && setEditing(null)} onSaved={refresh} />
      )}
    </div>
  );
}
