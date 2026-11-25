// Admin overview: sales and activity reports for the whole marketplace, plus "Reset demo data".
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import { getAllOrders, getAllProducts, getReports, getShops, getUsers } from "@/lib/api";
import { resetDemoData } from "@/lib/storage";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { OrderStatusBadge } from "@/components/order-status-badge";
import type { Order, OrderStatus, Product, Report, Shop, User } from "@/lib/types";

// Every order status, in order (for the "Orders by status" chart)
const statuses: OrderStatus[] = ["Pending", "Confirmed", "Ready for Pickup", "Completed", "Cancelled"];
// Label and color for each chart (used by shadcn's ChartContainer)
const salesConfig = { sales: { label: "Sales (₱)", color: "var(--chart-1)" } } satisfies ChartConfig;
const statusConfig = { count: { label: "Orders", color: "var(--chart-3)" } } satisfies ChartConfig;

// The admin overview page (/admin)
export default function AdminOverviewPage() {
  // Everything the overview needs; undefined until it's loaded
  const [data, setData] = useState<{ orders: Order[]; products: Product[]; users: User[]; shops: Shop[]; reports: Report[] }>();

  // Load everything at once
  useEffect(() => {
    Promise.all([getAllOrders(), getAllProducts(), getUsers(), getShops(), getReports()])
      .then(([orders, products, users, shops, reports]) => setData({ orders, products, users, shops, reports }));
  }, []);

  // Still loading
  if (!data) return <p className="text-muted-foreground">Loading...</p>;
  const { orders, products, users, shops, reports } = data;

  // Only completed orders count as sales
  const completed = orders.filter((o) => o.status === "Completed");
  const sales = completed.reduce((n, o) => n + o.total, 0);
  // Add up the sales for each day, oldest first, e.g. { day: "11-16", sales: 450 }
  const salesByDay = Object.entries(completed.reduce<Record<string, number>>((acc, o) => {
    const day = o.createdAt.slice(0, 10); acc[day] = (acc[day] ?? 0) + o.total; return acc;
  // Sort by date, then keep just "MM-DD" for the chart labels
  }, {})).sort(([a], [b]) => a.localeCompare(b)).map(([day, sales]) => ({ day: day.slice(5), sales }));
  // How many orders are in each status
  const byStatus = statuses.map((s) => ({ status: s, count: orders.filter((o) => o.status === s).length }));

  // Things waiting for the admin
  const todo = [
    { label: "seller requests", count: users.filter((u) => u.sellerStatus === "pending").length, href: "/admin/sellers" },
    { label: "listings to review", count: products.filter((p) => p.status === "pending").length, href: "/admin/listings" },
    { label: "open reports", count: reports.filter((r) => r.status === "open").length, href: "/admin/reports" },
  ];

  // The five numbers in the stats row
  const stats = [
    { label: "Completed sales", value: `₱${sales.toLocaleString()}` },
    { label: "Orders", value: orders.length },
    { label: "Live products", value: products.filter((p) => p.status === "approved").length },
    { label: "Shops", value: shops.length },
    { label: "Users", value: users.length },
  ];

  // "Reset demo data": wipe the saved data, then reload the site
  function reset() {
    resetDemoData();
    window.location.assign(window.location.origin); // full reload so every page starts fresh
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-bold">Overview</h1>

      {/* Waiting for you */}
      <div className="flex flex-wrap gap-3">
        {todo.map((t) => (
          <Link key={t.href} href={t.href}
            className="flex items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm transition hover:border-primary hover:text-primary">
            {/* The number is bold maroon when something is waiting, grey when it's 0 */}
            <span className={t.count > 0 ? "font-bold text-primary tabular-nums" : "tabular-nums text-muted-foreground"}>{t.count}</span> {t.label}
          </Link>
        ))}
      </div>

      {/* Stats row (gap-px + bg-border makes thin lines between the boxes) */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border bg-border md:grid-cols-5">
        {stats.map((s) => (
          // The last box fills the whole row on phones, so there's no empty gap
          <div key={s.label} className="bg-card p-4 last:col-span-2 md:last:col-span-1">
            <dt className="text-sm text-muted-foreground">{s.label}</dt>
            <dd className="font-display text-2xl font-bold tabular-nums">{s.value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Sales per day</CardTitle><CardDescription>Completed orders across all shops</CardDescription></CardHeader>
          <CardContent>
            {salesByDay.length === 0 ? <p className="text-muted-foreground">No completed sales yet.</p> : (
              // Bar chart: sales per day
              <ChartContainer config={salesConfig} className="h-56 w-full">
                {/* margin top leaves room for the peso labels above the bars */}
                <BarChart data={salesByDay} margin={{ top: 24 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="day" tickLine={false} axisLine={false} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Bar dataKey="sales" fill="var(--color-sales)" radius={4} maxBarSize={56}>
                  {/* Peso amount above each bar */}
                  <LabelList dataKey="sales" position="top" className="fill-foreground" fontSize={12} formatter={(v) => `₱${Number(v).toLocaleString()}`} />
                </Bar>
                </BarChart>
              </ChartContainer>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Orders by status</CardTitle><CardDescription>Every order placed</CardDescription></CardHeader>
          <CardContent>
            {/* Sideways bar chart: orders per status */}
            <ChartContainer config={statusConfig} className="h-56 w-full">
              {/* layout="vertical" makes the bars go sideways, with the status names on the left */}
              <BarChart data={byStatus} layout="vertical" margin={{ left: 20, right: 32 }}>
                {/* The number axis is hidden (the labels at the bar ends show the counts) */}
                <XAxis type="number" allowDecimals={false} hide />
                <YAxis type="category" dataKey="status" tickLine={false} axisLine={false} width={110} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={4} maxBarSize={28}>
                  {/* Number of orders at the end of each bar */}
                  <LabelList dataKey="count" position="right" className="fill-foreground" fontSize={12} />
                </Bar>
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>

      {/* The 5 newest orders */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div><CardTitle>Recent activity</CardTitle><CardDescription>Latest orders</CardDescription></div>
          <Button asChild variant="outline" size="sm"><Link href="/admin/orders">All orders</Link></Button>
        </CardHeader>
        <CardContent className="flex flex-col divide-y">
          {/* The 5 newest orders: number, shop, buyer, total and status */}
          {orders.length === 0 ? <p className="text-muted-foreground">No orders yet.</p> : orders.slice(0, 5).map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm first:pt-0">
              <span><span className="font-medium">#{o.id}</span> · {shops.find((s) => s.id === o.shopId)?.name} · {users.find((u) => u.id === o.buyerId)?.name}</span>
              <span className="flex w-full items-center justify-between gap-3 sm:w-auto"><span className="tabular-nums sm:min-w-20 sm:text-right">₱{o.total.toLocaleString()}</span><OrderStatusBadge status={o.status} /></span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Reset button (asks "Are you sure?" first) */}
      <Card className="border-destructive/30">
        <CardHeader>
          <CardTitle>Reset demo data</CardTitle>
          <CardDescription>Puts the site back to its starting shops, products and accounts. Use it before a presentation.</CardDescription>
        </CardHeader>
        <CardContent>
          <ConfirmButton title="Reset all demo data?" description="Every order, new account, product change and report saved in this browser will be erased, and you will be logged out." confirmLabel="Reset" onConfirm={reset}>
            <Button variant="destructive">Reset demo data</Button>
          </ConfirmButton>
        </CardContent>
      </Card>
    </div>
  );
}
