// Guard for every page under /seller: only logged-in sellers may see them.
// Anyone else is sent to the login page.
// It also shows which shop (or seller profile) this dashboard belongs to, at the top of every seller page.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { getShopByOwner } from "@/lib/api";
import { DashboardNav } from "@/components/dashboard-nav";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { Shop } from "@/lib/types";

// Wraps every seller page (see app/seller/layout.tsx)
export function SellerGuard({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  // The seller's shop, shown in the header
  const [shop, setShop] = useState<Shop>();

  // Once we know who is logged in, redirect non-sellers to /login.
  // replace (not push) so the Back button doesn't return to this blocked page.
  useEffect(() => {
    if (ready && user?.role !== "seller") router.replace("/login");
  }, [ready, user, router]);

  // Load the seller's shop for the header (and again when they save their profile)
  useEffect(() => {
    if (user?.role !== "seller") return;
    // getShopByOwner finds the shop whose ownerId is this seller
    const load = () => { getShopByOwner(user.id).then(setShop); };
    load();
    // "km:data" fires whenever something is saved, e.g. after they edit their shop profile
    window.addEventListener("km:data", load);
    return () => window.removeEventListener("km:data", load);
  }, [user]);

  // Show nothing while checking, so the dashboard never flashes for the wrong user.
  if (!ready || user?.role !== "seller") return null;

  return (
    <div className="flex flex-col gap-6">
      {/* Whose dashboard this is */}
      {shop && (
        <div style={{ viewTransitionName: "dash-head" }} className="flex flex-wrap items-center gap-4">
          {/* Logo and name stay side by side, even on phones */}
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
            <Avatar className="size-12 shrink-0 ring-2 ring-accent sm:size-14">
              <AvatarImage src={shop.logo} alt="" />
              {/* No logo: show the first 2 letters of the shop name instead */}
              <AvatarFallback className="font-bold">{shop.name.slice(0, 2)}</AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col">
              <span className="text-sm text-muted-foreground">{shop.kind === "personal" ? "Your seller page" : "Your shop"}</span>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="truncate font-display text-xl font-bold sm:text-2xl">{shop.name}</span>
                <Badge variant="outline">{shop.category}</Badge>
              </span>
            </div>
          </div>
          {/* Opens the shop page the way buyers see it */}
          <Button asChild variant="outline" size="sm" className="ml-auto">
            <Link href={`/shops/${shop.id}`}><ExternalLink data-icon="inline-start" /> View as a buyer</Link>
          </Button>
        </div>
      )}
      {/* Seller tabs, then the page itself */}
      <DashboardNav title="Seller dashboard" links={[{ href: "/seller", label: "Overview" }, { href: "/seller/products", label: "Products" }, { href: "/seller/orders", label: "Orders" }, { href: "/seller/shop", label: "Profile" }]} />
      {children}
    </div>
  );
}
