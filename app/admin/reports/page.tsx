// Admin: reports from buyers about shops or products. Resolve them, or remove the product.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { getAllProducts, getReports, getShops, getUsers, resolveReport, setProductStatus } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmButton } from "@/components/confirm-button";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Product, Report, Shop, User } from "@/lib/types";

// Resolved reports drop off this page after this many days (they stay in the database)
const KEEP_RESOLVED_DAYS = 30;

// true if a resolved report is older than KEEP_RESOLVED_DAYS
function isExpired(r: Report) {
  if (r.status !== "resolved" || !r.resolvedAt) return false;
  // Time since it was resolved (in milliseconds) compared with 30 days in milliseconds
  return Date.now() - new Date(r.resolvedAt).getTime() > KEEP_RESOLVED_DAYS * 24 * 60 * 60 * 1000;
}

// The admin's reports page (/admin/reports)
export default function AdminReportsPage() {
  // The reports, plus products/shops/users so we can show names instead of ids
  const [reports, setReports] = useState<Report[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // Load the reports (newest first) and the names they point to
  function refresh() {
    // Newest first, and open reports above resolved ones
    getReports().then((list) => setReports([...list].filter((r) => !isExpired(r)).reverse().sort((a, b) => Number(a.status === "resolved") - Number(b.status === "resolved"))));
    getAllProducts().then(setProducts);
    getShops().then(setShops);
    getUsers().then(setUsers);
  }
  // Load when the page opens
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
      <div className="flex flex-col gap-1">
        <h1 className="font-display text-3xl font-bold">Reports</h1>
        <p className="text-sm text-muted-foreground">Resolved reports disappear from here after {KEEP_RESOLVED_DAYS} days.</p>
      </div>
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
                  {/* Link to the reported shop or product ("Deleted item" if it no longer exists) */}
                  <Link href={targetHref(r)} className="font-medium hover:text-primary">{targetName(r) ?? "Deleted item"}</Link>
                  {r.status === "resolved" && <Badge variant="secondary">Resolved</Badge>}
                </span>
                <span className="text-sm">{r.reason}</span>
                <span className="text-xs text-muted-foreground">From {users.find((u) => u.id === r.reporterId)?.name ?? "a buyer"}</span>
              </div>
              {/* Action buttons, only for reports that are still open */}
              {r.status === "open" && (
                <div className="flex gap-2">
                  {/* Products can also be removed straight from here (asks first); shops are removed from Users & shops */}
                  {r.target.type === "product" && (
                    <ConfirmButton
                      title={`Remove ${targetName(r) ?? "this product"}?`}
                      description="It's taken off the shop and the catalog, and this report is marked resolved. The seller can't put it back."
                      confirmLabel="Remove product"
                      onConfirm={() => resolve(r, true)}
                    >
                      <Button size="sm" variant="outline">Remove product</Button>
                    </ConfirmButton>
                  )}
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
