// Seller overview: sales summary, chart, low-stock list and new-order alert.
"use client";

import { stockText } from "@/lib/format";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis } from "recharts";
import { getShopByOwner, getOrdersForShop, getProducts } from "@/lib/api";
import { load } from "@/lib/storage";
import { useAuth } from "@/lib/auth-context";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import type { Order, Product, Shop } from "@/lib/types";

// Chart bar color and label
const chartConfig = { sales: { label: "Sales (₱)", color: "var(--chart-1)" } } satisfies ChartConfig;

// The seller's overview page (/seller)
export default function SellerOverviewPage() {
  const { user } = useAuth();
  // This seller's shop, orders and products, plus the new-order count
  const [shop, setShop] = useState<Shop>();
  const [orders, setOrders] = useState<Order[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [newOrders, setNewOrders] = useState(0);

  // Load this seller's shop, orders and products
  useEffect(() => {
    if (!user) return;
    // Find the seller's shop first, then load its orders and approved products
    getShopByOwner(user.id).then(async (s) => {
      if (!s) return;
      setShop(s);
      const list = await getOrdersForShop(s.id);
      setOrders(list);
      setProducts(await getProducts({ shopId: s.id, includePaused: true }));

      // New-order alert: pending orders the seller hasn't opened the Orders page for yet
      // The Orders page saves which order ids the seller has opened (seen-order-ids:<shop id>)
      const seen = load<string[]>(`seen-order-ids:${s.id}`, []);
      setNewOrders(list.filter((o) => o.status === "Pending" && !seen.includes(o.id)).length);
    });
  }, [user]);

  // Sales summary: totals worked out from the shop's orders

  // Only completed orders count as sales
  const completed = orders.filter((o) => o.status === "Completed");

  // Total sales
  const totalSales = completed.reduce((sum, o) => sum + o.total, 0);

  // Sales per day for the chart
  const byDay = Object.entries(
    // Add up each completed order's total under its date, e.g. { "2026-11-16": 450, "2026-11-17": 120 }
    completed.reduce<Record<string, number>>((acc, o) => {
      const day = o.createdAt.slice(0, 10);   // "2026-11-16"
      acc[day] = (acc[day] ?? 0) + o.total;
      return acc;
    }, {})
  // ...then turn that into a list the chart can read: [{ day, sales }, ...]
  ).map(([day, sales]) => ({ day, sales }));

  // Products with 5 or fewer left
  const lowStock = products.filter((p) => p.stock <= 5);

  // Still loading
  if (!shop) return <p className="text-muted-foreground">Loading your shop...</p>;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-bold">Overview</h1>

      {/* New-order alert */}
      {newOrders > 0 && (
        <Card className="border-primary">
          <CardHeader>
            <CardTitle>You have {newOrders} new order{newOrders > 1 ? "s" : ""}</CardTitle>
            <CardDescription>Accept them so buyers know you&apos;re preparing their items.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild><Link href="/seller/orders">View orders</Link></Button>
          </CardContent>
        </Card>
      )}

      {/* Summary numbers */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          {/* Three cards: total sales, pending orders, completed orders */}
          <CardHeader><CardDescription>Total sales</CardDescription><CardTitle>₱{totalSales.toLocaleString()}</CardTitle></CardHeader>
        </Card>
        <Card>
          <CardHeader><CardDescription>Pending orders</CardDescription><CardTitle>{orders.filter((o) => o.status === "Pending").length}</CardTitle></CardHeader>
        </Card>
        <Card>
          <CardHeader><CardDescription>Completed orders</CardDescription><CardTitle>{completed.length}</CardTitle></CardHeader>
        </Card>
      </div>

      {/* Sales per day chart */}
      <Card>
        <CardHeader>
          <CardTitle>Sales per day</CardTitle>
          <CardDescription>Completed orders only</CardDescription>
        </CardHeader>
        <CardContent>
          {byDay.length === 0 ? (
            <p className="text-muted-foreground">No completed sales yet.</p>
          ) : (
            // Bar chart: one bar per day
            <ChartContainer config={chartConfig} className="h-64 w-full">
              {/* margin top leaves room for the peso labels above the bars */}
              <BarChart data={byDay} margin={{ top: 24 }}>
                {/* Horizontal grid lines only, the dates along the bottom, and a tooltip when you hover a bar */}
                <CartesianGrid vertical={false} />
                <XAxis dataKey="day" tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                {/* The bars use the chart color from chartConfig, with rounded corners and a max width */}
                <Bar dataKey="sales" fill="var(--color-sales)" radius={4} maxBarSize={56}>
                  {/* Peso amount above each bar */}
                  <LabelList dataKey="sales" position="top" className="fill-foreground" fontSize={12} formatter={(v) => `₱${Number(v).toLocaleString()}`} />
                </Bar>
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      {/* Low-stock list */}
      <Card>
        <CardHeader>
          <CardTitle>Low stock</CardTitle>
          <CardDescription>5 or fewer left</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {lowStock.length === 0 ? (
            <p className="text-muted-foreground">All products are well stocked.</p>
          ) : (
            // One line per low-stock product
            lowStock.map((p) => (
              <p key={p.id}>{p.name}: <span className="font-semibold">{stockText(p.category, p.stock).toLowerCase()}</span></p>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}