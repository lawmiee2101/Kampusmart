// Admin: approve new product listings, remove ones that break the rules, or restore them.
"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { getAllProducts, getShops, setProductStatus } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Product, Shop } from "@/lib/types";

type Status = Product["status"];
const tabs: { value: Status; label: string }[] = [
  { value: "pending", label: "Waiting for review" },
  { value: "approved", label: "Live" },
  { value: "removed", label: "Removed" },
];

export default function AdminListingsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [tab, setTab] = useState<Status>("pending");

  function refresh() {
    getAllProducts().then((list) => setProducts([...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt))));
    getShops().then(setShops);
  }
  useEffect(refresh, []);

  async function setStatus(p: Product, status: Status) {
    await setProductStatus(p.id, status);
    toast.success(`${p.name} ${status === "approved" ? "is now live" : status === "removed" ? "was removed" : "updated"}.`);
    refresh();
  }

  const shown = products.filter((p) => p.status === tab);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-bold">Listings</h1>
      <Tabs value={tab} onValueChange={(v) => setTab(v as Status)}>
        <TabsList className="flex-wrap">
          {tabs.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label} ({products.filter((p) => p.status === t.value).length})</TabsTrigger>)}
        </TabsList>
      </Tabs>

      {shown.length === 0 ? (
        <Empty className="border border-dashed"><EmptyHeader><EmptyTitle>Nothing here</EmptyTitle></EmptyHeader></Empty>
      ) : (
        <ul className="flex flex-col divide-y rounded-2xl border bg-card">
          {shown.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 p-4">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-muted">
                <Image src={p.photos[0]} alt="" fill sizes="64px" className="object-cover" />
              </div>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">{p.name}</span>
                <span className="text-sm text-muted-foreground">
                  <Link href={`/shops/${p.shopId}`} className="hover:text-primary">{shops.find((s) => s.id === p.shopId)?.name}</Link> · ₱{p.price.toLocaleString()} · {p.category} · {p.stock} in stock
                </span>
                {p.description && <span className="line-clamp-1 text-sm text-muted-foreground">{p.description}</span>}
              </div>
              <div className="flex gap-2">
                {p.status !== "approved" && <Button size="sm" onClick={() => setStatus(p, "approved")}>{p.status === "removed" ? "Restore" : "Approve"}</Button>}
                {p.status !== "removed" && <Button size="sm" variant="outline" onClick={() => setStatus(p, "removed")}>{p.status === "pending" ? "Reject" : "Remove"}</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
