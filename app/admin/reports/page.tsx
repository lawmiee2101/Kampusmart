// Admin: reports from buyers about shops or products. Resolve them, or remove the product.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { getAllProducts, getReports, getShops, getUsers, resolveReport, setProductStatus } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Product, Report, Shop, User } from "@/lib/types";

// The admin's reports page (/admin/reports)
export default function AdminReportsPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // Load the reports (newest first) and the names they point to
  function refresh() {
    // Newest first, and open reports above resolved ones
    getReports().then((list) => setReports([...list].reverse().sort((a, b) => Number(a.status === "resolved") - Number(b.status === "resolved"))));
    getAllProducts().then(setProducts);
    getShops().then(setShops);
    getUsers().then(setUsers);
  }
  useEffect(refresh, []);

  // Mark a report as handled (and optionally remove the reported product)
  async function resolve(r: Report, removeIt = false) {
    if (removeIt) await setProductStatus(r.target.id, "removed");
    await resolveReport(r.id);
    toast.success(removeIt ? "Product removed and report resolved." : "Report resolved.");
    refresh();
  }

  // Name and link of the shop or product that was reported
  const targetName = (r: Report) =>
    r.target.type === "shop" ? shops.find((s) => s.id === r.target.id)?.name : products.find((p) => p.id === r.target.id)?.name;
  const targetHref = (r: Report) => (r.target.type === "shop" ? `/shops/${r.target.id}` : `/products/${r.target.id}`);

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-bold">Reports</h1>
      {/* No reports: message. Otherwise: one row per report */}
      {reports.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader><EmptyTitle>No reports</EmptyTitle><EmptyDescription>When buyers report a shop or product, it shows up here.</EmptyDescription></EmptyHeader>
        </Empty>
      ) : (
        <ul className="flex flex-col divide-y rounded-2xl border bg-card">
          {reports.map((r) => (
            <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 p-4">
              {/* What was reported, why, and by whom */}
              <div className="flex min-w-0 flex-col gap-1">
                <span className="flex flex-wrap items-center gap-2">
                  <Badge variant="outline" className="capitalize">{r.target.type}</Badge>
                  <Link href={targetHref(r)} className="font-medium hover:text-primary">{targetName(r) ?? "Deleted item"}</Link>
                  {r.status === "resolved" && <Badge variant="secondary">Resolved</Badge>}
                </span>
                <span className="text-sm">{r.reason}</span>
                <span className="text-xs text-muted-foreground">From {users.find((u) => u.id === r.reporterId)?.name ?? "a buyer"}</span>
              </div>
              {/* Action buttons, only for reports that are still open */}
              {r.status === "open" && (
                <div className="flex gap-2">
                  {r.target.type === "product" && <Button size="sm" variant="outline" onClick={() => resolve(r, true)}>Remove product</Button>}
                  <Button size="sm" onClick={() => resolve(r)}>Mark resolved</Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
