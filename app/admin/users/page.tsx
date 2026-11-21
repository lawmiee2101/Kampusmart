// Admin: every account and every shop, with search.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { getShops, getUsers, getAllProducts } from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { Product, Shop, User } from "@/lib/types";

// The admin's users & shops page (/admin/users)
export default function AdminUsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [q, setQ] = useState("");

  // Load all users, shops and products
  useEffect(() => {
    getUsers().then(setUsers);
    getShops().then(setShops);
    getAllProducts().then(setProducts);
  }, []);

  // true if any of the given fields contains the search text
  const match = (...fields: (string | undefined)[]) => fields.some((f) => f?.toLowerCase().includes(q.toLowerCase()));
  const shownUsers = users.filter((u) => match(u.name, u.email, u.studentNumber, u.course));
  const shownShops = shops.filter((s) => match(s.name, s.category, users.find((u) => u.id === s.ownerId)?.name));

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-bold">Users & shops</h1>
      {/* Search box (searches both tabs) */}
      <div className="relative max-w-md">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" placeholder="Search by name, email, student number..." value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Tabs defaultValue="users">
        {/* Two tabs: users and shops */}
        <TabsList>
          <TabsTrigger value="users">Users ({shownUsers.length})</TabsTrigger>
          <TabsTrigger value="shops">Shops ({shownShops.length})</TabsTrigger>
        </TabsList>
        {/* Users tab: a table of accounts */}
        <TabsContent value="users">
          {/* Phones: one card per account */}
          <ul className="flex flex-col divide-y rounded-2xl border bg-card md:hidden">
            {shownUsers.map((u) => (
              <li key={u.id} className="flex flex-col gap-1 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{u.name}</span>
                  <span className="flex flex-wrap gap-1">
                    <Badge variant={u.role === "admin" ? "default" : u.role === "seller" ? "secondary" : "outline"} className="capitalize">{u.role}</Badge>
                    {u.sellerStatus === "pending" && <Badge className="bg-accent text-accent-foreground">Applied to sell</Badge>}
                  </span>
                </div>
                <span className="break-all text-sm text-muted-foreground">{u.email} · {u.contactNumber}</span>
                {u.studentNumber && <span className="text-sm text-muted-foreground">{u.studentNumber}{u.course && ` · ${u.course}`}</span>}
              </li>
            ))}
          </ul>

          {/* Tablets and up: a table */}
          <div className="hidden overflow-x-auto rounded-2xl border bg-card md:block">
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Student no. / course</TableHead><TableHead>Contact</TableHead><TableHead>Role</TableHead></TableRow></TableHeader>
              <TableBody>
                {shownUsers.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{u.studentNumber ?? "—"}{u.course && <div className="text-xs text-muted-foreground">{u.course}</div>}</TableCell>
                    <TableCell>{u.contactNumber}</TableCell>
                    {/* Role badge, plus "Applied to sell" if pending */}
                    <TableCell className="flex flex-wrap gap-1">
                      <Badge variant={u.role === "admin" ? "default" : u.role === "seller" ? "secondary" : "outline"} className="capitalize">{u.role}</Badge>
                      {u.sellerStatus === "pending" && <Badge className="bg-accent text-accent-foreground">Applied to sell</Badge>}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        {/* Shops tab: one card per shop, linking to its page */}
        <TabsContent value="shops">
          <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {shownShops.map((s) => (
              <li key={s.id}>
                <Link href={`/shops/${s.id}`} className="flex items-center gap-3 rounded-2xl border bg-card p-4 transition hover:border-primary/40">
                  <Avatar className="size-11"><AvatarImage src={s.logo} alt="" /><AvatarFallback>{s.name.slice(0, 2)}</AvatarFallback></Avatar>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate font-medium">{s.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {users.find((u) => u.id === s.ownerId)?.name} · {products.filter((p) => p.shopId === s.id && p.status === "approved").length} live products
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </div>
  );
}
