// A shop's page: banner, description, contact, pickup points and all its products.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { MapPin, Phone, Package, ExternalLink } from "lucide-react";
import { getProducts, getShop } from "@/lib/api";
import { ProductCard, ProductCardSkeleton } from "@/components/product-card";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty";
import { ReportButton } from "@/components/report-button";
import { QrZoom } from "@/components/qr-zoom";
import type { Product, Shop } from "@/lib/types";

// One shop's page (/shops/<id>)
export default function ShopPage() {
  // The shop id from the address, e.g. /shops/s1 -> "s1"
  const { id } = useParams<{ id: string }>();
  const [shop, setShop] = useState<Shop | null | undefined>(undefined); // undefined = still loading
  // The shop's approved products
  const [products, setProducts] = useState<Product[]>([]);

  // Load the shop and its approved products
  useEffect(() => {
    getShop(id).then((s) => setShop(s ?? null));
    getProducts({ shopId: id }).then(setProducts);
  }, [id]);

  // No shop with this id: show a message
  if (shop === null) {
    return (
      <Empty>
        <EmptyHeader><EmptyTitle>Shop not found</EmptyTitle><EmptyDescription>This shop may have closed.</EmptyDescription></EmptyHeader>
        <EmptyContent><Button asChild><Link href="/products">Browse products</Link></Button></EmptyContent>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-10">
      {/* Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-lagoon p-6 text-lagoon-foreground md:p-10">
        {/* Two blurred color circles for decoration */}
        <div aria-hidden className="absolute -right-10 -top-10 size-56 rounded-full bg-accent/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-16 left-10 size-56 rounded-full bg-primary/40 blur-3xl" />
        {/* Still loading: gray placeholders. Loaded: the shop's details */}
        {shop === undefined ? (
          <div className="relative flex items-center gap-4"><Skeleton className="size-20 rounded-full bg-white/20" /><Skeleton className="h-10 w-64 bg-white/20" /></div>
        ) : (
          <div className="relative flex flex-col gap-4 md:flex-row md:items-center animate-in fade-in slide-in-from-bottom-3 duration-500">
            {/* Logo (or the seller's photo for individual sellers) */}
            <Avatar className={shop.kind === "personal" ? "size-24 ring-4 ring-accent" : "size-20 ring-4 ring-accent"}>
              <AvatarImage src={shop.logo} alt="" />
              <AvatarFallback className="text-xl font-bold text-foreground">{shop.name.slice(0, 2)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-col gap-2">
              <span className="flex flex-wrap gap-2">
                {/* Category + "individual seller" or "shop" tag */}
                <Badge className="bg-accent text-accent-foreground">{shop.category}</Badge>
                <Badge variant="outline" className="border-lagoon-foreground/40 text-lagoon-foreground">{shop.kind === "personal" ? "Individual seller" : "Student shop"}</Badge>
              </span>
              <h1 className="font-display text-3xl font-bold md:text-5xl">{shop.name}</h1>
              <p className="max-w-xl text-lagoon-foreground">{shop.description}</p>
              {/* Pickup points, phone number, item count */}
              <div className="flex flex-wrap gap-x-5 gap-y-1 pt-1 text-sm text-lagoon-foreground">
                <span className="flex items-center gap-1.5"><MapPin className="size-4" /> {shop.pickupPoints.join(" · ")}</span>
                {/* Only show the phone number if the seller added one */}
                {shop.contactNumber && <span className="flex items-center gap-1.5"><Phone className="size-4" /> {shop.contactNumber}</span>}
                <span className="flex items-center gap-1.5"><Package className="size-4" /> {products.length} items</span>
              </div>
              {/* Seller's Facebook page or profile, if they added one */}
              {shop.facebookUrl && (
                // Opens in a new tab; noopener stops the other site from controlling this tab
                <a href={shop.facebookUrl} target="_blank" rel="noopener noreferrer"
                  className="mt-1 inline-flex w-fit items-center gap-2 rounded-full bg-lagoon-foreground/15 px-4 py-1.5 text-sm font-medium text-lagoon-foreground transition hover:bg-lagoon-foreground/25">
                  <ExternalLink className="size-4" /> {shop.kind === "personal" ? "Facebook profile" : "Facebook page"}
                </a>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Payment + report */}
      {shop && (
        <section className="grid gap-6 rounded-2xl border bg-card p-5 sm:grid-cols-[auto_1fr] sm:items-center">
          {/* The shop's GCash/Maya QR (tap to enlarge), or a note if they haven't added one */}
          {shop.paymentQr ? (
            <QrZoom src={shop.paymentQr} shopName={shop.name} className="size-36" />
          ) : (
            <div className="grid size-36 place-items-center rounded-lg border bg-muted p-3 text-center text-xs text-muted-foreground">No QR code yet</div>
          )}
          <div className="flex flex-col gap-2">
            <h2 className="font-display text-xl font-bold">Pay with GCash or Maya</h2>
            <p className="max-w-prose text-sm text-muted-foreground">
              Tap the code to see it full size. Scan it when you check out, then upload your payment screenshot. You can also pay in cash when you meet.
              {/* Add the seller's number only if they have one */}
              {shop.contactNumber && <> Questions? Text {shop.contactNumber}.</>}
            </p>
            {/* Report this shop to the admin */}
            <ReportButton type="shop" id={shop.id} name={shop.name} className="self-start px-0 text-muted-foreground" />
          </div>
        </section>
      )}

      {/* Products */}
      <section className="flex flex-col gap-4">
        <h2 className="font-display text-2xl font-bold">Products</h2>
        {/* Loading placeholders, "no products yet", or the product grid */}
        {shop === undefined ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">{Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}</div>
        ) : products.length === 0 ? (
          <p className="text-muted-foreground">No products yet. Check back soon!</p>
        ) : (
          <div className="stagger grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {products.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        )}
      </section>
    </div>
  );
}
