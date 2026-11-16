// The top navigation bar. Shows different links for buyers, sellers and admins,
// and turns into a slide-in menu on phones.
"use client";

import Link from "next/link";
import { ShoppingCart, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import Image from "next/image";

// The page links. Used twice: in the desktop bar and in the phone menu.
function NavLinks() {
  const { user } = useAuth();
  return (
    <>
      <Link href="/products">Shop</Link>
      {/* Buyer links: buyers AND sellers (a seller is a buyer who also has a shop) */}
      {user && user.role !== "admin" && <Link href="/orders">My orders</Link>}
      {user && user.role !== "admin" && <Link href="/wishlist">Wishlist</Link>}
      {/* Seller-only and admin-only links */}
      {user?.role === "seller" && <Link href="/seller">Seller dashboard</Link>}
      {user?.role === "admin" && <Link href="/admin">Admin</Link>}
      <Link href="/about">About</Link>
    </>
  );
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart(); // number of items in the cart, for the badge

  return (
    <header className="border-b bg-background">
      <nav className="mx-auto flex max-w-6xl items-center gap-6 px-4 py-3">
        {/* Logo: icon + name, goes back to the home page */}
        <Link href="/" className="flex items-center gap-2 font-display text-2xl font-bold text-primary">
        <Image src="/images/kampusmart_logo.png" alt="" width={40} height={37} priority />
        KampusMart
        </Link>

        {/* Desktop links: hidden on phones, shown from 768px wide (md) */}
        <div className="hidden gap-6 md:flex"><NavLinks /></div>

        {/* Right side: cart, login/logout, phone menu button */}
        <div className="ml-auto flex items-center gap-2">
          <Button variant="ghost" asChild>
            <Link href="/cart">
              <ShoppingCart data-icon="inline-start" />
              Cart {count > 0 && <Badge>{count}</Badge>}
            </Link>
          </Button>

          {user ? (
            <Button variant="outline" onClick={logout}>Log out</Button>
          ) : (
            <Button asChild><Link href="/login">Log in</Link></Button>
          )}

          {/* Phone menu: the menu icon opens a panel that slides in from the side */}
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open menu"><Menu /></Button>
            </SheetTrigger>
            <SheetContent>
              <SheetTitle>Menu</SheetTitle> {/* required for screen readers */}
              <div className="flex flex-col gap-4 p-4"><NavLinks /></div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}