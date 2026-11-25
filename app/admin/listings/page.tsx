// Admin: approve new product listings, remove ones that break the rules, or restore them.
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { getAllProducts, getShops, setProductStatus } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Product, Shop } from "@/lib/types";

// The three tabs, one for each product status
type Status = Product["status"];
const tabs: { value: Status; label: string }[] = [
  { value: "pending", label: "Waiting for review" },
  { value: "approved", label: "Live" },
  { value: "removed", label: "Removed" },
];

// The admin's listings page (/admin/listings)
export default function AdminListingsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  // Which tab is open (starts on "Waiting for review")
  const [tab, setTab] = useState<Status>("pending");

  // Load every product (newest first) and the shop names
  function refresh() {
    getAllProducts().then((list) => setProducts([...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))));
    getShops().then(setShops);
  }
  // Load the lists when the page opens
  useEffect(refresh, []);

  // Approve, remove or restore one product, then reload the list
  async function setStatus(p: Product, status: Status) {
    await setProductStatus(p.id, status);
    // e.g. "Ube Pandesal is now live."
    toast.success(`${p.name} ${status === "approved" ? "is now live" : status === "removed" ? "was removed" : "updated"}.`);
    refresh();
  }

  // Only the products in the selected tab
  const shown = products.filter((p) => p.status === tab);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-bold">Listings</h1>
      {/* Tabs with a count, e.g. "Live (45)" */}
      <Tabs value={tab} onValueChange={(v) => setTab(v as Status)}>
        <TabsList className="flex-wrap">
          {/* Each tab shows how many products have that status */}
          {tabs.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label} ({products.filter((p) => p.status === t.value).length})</TabsTrigger>)}
        </TabsList>
      </Tabs>

      {/* Empty tab: message. Otherwise: one row per product */}
      {shown.length === 0 ? (
        <Empty className="border border-dashed"><EmptyHeader><EmptyTitle>Nothing here</EmptyTitle></EmptyHeader></Empty>
      ) : (
        <ul className="flex flex-col divide-y rounded-2xl border bg-card">
          {shown.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
              {/* Photo */}
              <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                <Image src={p.photos[0]} alt="" fill sizes="64px" className="object-cover" />
              </div>
              {/* Name, shop, price and description (whole row on phones, so the buttons go underneath) */}
              <div className="flex min-w-0 flex-1 basis-[calc(100%-5rem)] flex-col sm:basis-0">
                <span className="font-medium">{p.name}</span>
                <span className="text-sm text-muted-foreground">
                  <Link href={`/shops/${p.shopId}`} className="hover:text-primary">{shops.find((s) => s.id === p.shopId)?.name}</Link> · ₱{p.price.toLocaleString()} · {p.category} · {p.stock} in stock
                </span>
                {/* Description cut to one line */}
                {p.description && <span className="line-clamp-1 text-sm text-muted-foreground">{p.description}</span>}
              </div>
              {/* Buttons depend on the status: Approve/Restore and Remove */}
              <div className="ml-20 flex gap-2 sm:ml-0">
                {/* Approve (pending) or Restore (removed); live products don't need it */}
                {p.status !== "approved" && <Button size="sm" onClick={() => setStatus(p, "approved")}>{p.status === "removed" ? "Restore" : "Approve"}</Button>}
                {/* Reject (pending) or Remove (live), asking first; removed products don't need it */}
                {p.status !== "removed" && (
                  <ConfirmButton
                    title={`${p.status === "pending" ? "Reject" : "Remove"} ${p.name}?`}
                    description={p.status === "pending"
                      ? "It won't go live. You can still approve it later from the Removed filter."
                      : "It's taken off the shop and the catalog. Orders already placed can still be finished, and you can cancel them in Orders if needed. You can restore it later."}
                    confirmLabel={p.status === "pending" ? "Reject" : "Remove"}
                    onConfirm={() => setStatus(p, "removed")}
                  >
                    <Button size="sm" variant="outline">{p.status === "pending" ? "Reject" : "Remove"}</Button>
                  </ConfirmButton>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
