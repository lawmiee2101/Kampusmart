// Admin: every account and every shop, with search.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Ban, Search, ShieldCheck, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { getShops, getUsers, getAllProducts, removeShop, setUserSuspended } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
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
  // q = the search text; me = the admin who is logged in (so they can't suspend themselves)
  const [q, setQ] = useState("");
  const { user: me } = useAuth();

  // Load all users, shops and products
  useEffect(() => {
    getUsers().then(setUsers);
    getShops().then(setShops);
    getAllProducts().then(setProducts);
  }, []);

  // Remove a shop, then reload the lists (the owner's role changes too)
  async function remove(shop: Shop) {
    try {
      await removeShop(shop.id);
      toast.success(`${shop.name} was removed.`);
      // Reload all three lists together
      const [u, s2, p] = await Promise.all([getUsers(), getShops(), getAllProducts()]);
      setUsers(u); setShops(s2); setProducts(p);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't remove the shop.");
    }
  }

  // Suspend an account, or lift the suspension
  async function toggleSuspend(u: User) {
    try {
      await setUserSuspended(u.id, !u.suspended);
      // Update just that user on screen instead of reloading everything
      setUsers((list) => list.map((x) => (x.id === u.id ? { ...x, suspended: !u.suspended } : x)));
      toast.success(u.suspended ? `${u.name} can list, order and apply to sell again.` : `${u.name} is suspended.`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't update the account.");
    }
  }

  // Suspend / Unsuspend button for one account (admins can't be suspended, and you can't suspend yourself)
  const suspendButton = (u: User) =>
    // Admin or yourself: no button. Suspended: Unsuspend (no pop-up). Otherwise: Suspend, asking first
    u.role === "admin" || u.id === me?.id ? null : u.suspended ? (
      <Button size="sm" variant="outline" className="w-28" onClick={() => toggleSuspend(u)}>
        <ShieldCheck data-icon="inline-start" /> Unsuspend
      </Button>
    ) : (
      <ConfirmButton
        title={`Suspend ${u.name}?`}
        description="They can still log in and browse, but can't add or edit products, place orders, or apply to sell until you unsuspend them. A seller's shop is hidden from buyers, and they can only decline or cancel their open orders. Nothing is deleted."
        confirmLabel="Suspend account"
        onConfirm={() => toggleSuspend(u)}
      >
        <Button size="sm" variant="outline" className="w-28"><Ban data-icon="inline-start" /> Suspend</Button>
      </ConfirmButton>
    );

  // Role badge, plus "Applied to sell" and "Suspended" when they apply
  const badges = (u: User) => (
    <>
      {/* Admins filled, sellers grey, buyers outlined */}
      <Badge variant={u.role === "admin" ? "default" : u.role === "seller" ? "secondary" : "outline"} className="capitalize">{u.role}</Badge>
      {u.sellerStatus === "pending" && <Badge className="bg-accent text-accent-foreground">Applied to sell</Badge>}
      {u.suspended && <Badge variant="destructive">Suspended</Badge>}
    </>
  );

  // true if any of the given fields contains the search text
  const match = (...fields: (string | undefined)[]) => fields.some((f) => f?.toLowerCase().includes(q.toLowerCase()));
  // Users are matched by name, email, student number or course; shops by name, category or owner's name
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
              // Name and badges, then email and number, student number and course, and the Suspend button
              <li key={u.id} className="flex flex-col gap-1 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">{u.name}</span>
                  <span className="flex flex-wrap gap-1">{badges(u)}</span>
                </div>
                <span className="break-all text-sm text-muted-foreground">{u.email} · {u.contactNumber}</span>
                {u.studentNumber && <span className="text-sm text-muted-foreground">{u.studentNumber}{u.course && ` · ${u.course}`}</span>}
                {suspendButton(u) && <div className="pt-2">{suspendButton(u)}</div>}
              </li>
            ))}
          </ul>

          {/* Tablets and up: a table */}
          <div className="hidden overflow-x-auto rounded-2xl border bg-card md:block">
            <Table>
              <TableHeader><TableRow><TableHead>Name</TableHead><TableHead>Email</TableHead><TableHead>Student no. / course</TableHead><TableHead>Contact</TableHead><TableHead>Role</TableHead><TableHead className="sr-only">Actions</TableHead></TableRow></TableHeader>
              <TableBody>
                {shownUsers.map((u) => (
                  <TableRow key={u.id}>
                    {/* Name, email, student number + course, contact, badges, Suspend button */}
                    <TableCell className="font-medium">{u.name}</TableCell>
                    <TableCell>{u.email}</TableCell>
                    <TableCell>{u.studentNumber ?? "—"}{u.course && <div className="text-xs text-muted-foreground">{u.course}</div>}</TableCell>
                    <TableCell>{u.contactNumber}</TableCell>
                    <TableCell><div className="flex flex-wrap gap-1">{badges(u)}</div></TableCell>
                    <TableCell className="text-right">{suspendButton(u)}</TableCell>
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
              <li key={s.id} className="flex items-center gap-2 rounded-2xl border bg-card p-4 transition hover:border-primary/40">
                {/* Click the shop to open its page */}
                <Link href={`/shops/${s.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                  {/* Logo (or initials), name, a Suspended tag if the owner is suspended, owner's name and live product count */}
                  <Avatar className="size-11"><AvatarImage src={s.logo} alt="" /><AvatarFallback>{s.name.slice(0, 2)}</AvatarFallback></Avatar>
                  <span className="flex min-w-0 flex-col">
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-medium">{s.name}</span>
                      {users.find((u) => u.id === s.ownerId)?.suspended && <Badge variant="destructive" className="shrink-0">Suspended</Badge>}
                    </span>
                    <span className="truncate text-xs text-muted-foreground">
                      {users.find((u) => u.id === s.ownerId)?.name} · {products.filter((p) => p.shopId === s.id && p.status === "approved").length} live products
                    </span>
                  </span>
                </Link>
                {/* Remove the whole shop (asks first) */}
                <ConfirmButton
                  title={`Remove ${s.name}?`}
                  description="This deletes the shop, all its products and its finished orders, and turns the owner back into a buyer. It can't be undone. Shops with unfinished orders can't be removed."
                  confirmLabel="Remove shop"
                  onConfirm={() => remove(s)}
                >
                  <Button size="icon" variant="ghost" aria-label={`Remove ${s.name}`} className="shrink-0 text-muted-foreground hover:text-destructive">
                    <Trash2 />
                  </Button>
                </ConfirmButton>
              </li>
            ))}
          </ul>
        </TabsContent>
      </Tabs>
    </div>
  );
}
