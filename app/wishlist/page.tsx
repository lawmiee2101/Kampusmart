// Wishlist: products the buyer hearted.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { getAllProducts, getShops } from "@/lib/api";
import { useWishlist } from "@/lib/wishlist";
import { ProductCard } from "@/components/product-card";
import { Button } from "@/components/ui/button";
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty";
import type { Product, Shop } from "@/lib/types";

// The wishlist page (/wishlist)
export default function WishlistPage() {
  // ids = the hearted product ids; products/shops = everything, so we can show names and photos
  const { ids } = useWishlist();
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);

  // Load every product and shop once
  useEffect(() => {
    getAllProducts().then(setProducts);
    getShops().then(setShops);
  }, []);

  // Only the hearted products that are still for sale
  const saved = products.filter((p) => ids.includes(p.id) && p.status === "approved");
  // Find a shop's name from its id (shown on each card)
  const shopName = (id: string) => shops.find((s) => s.id === id)?.name;

  return (
    <div className="flex flex-col gap-6">
      {/* Page title */}
      <div>
        <h1 className="font-display text-4xl font-bold">Wishlist</h1>
        <p className="text-muted-foreground">Things you&apos;ve saved for later.</p>
      </div>
      {/* Nothing saved: friendly message. Otherwise: a grid of product cards */}
      {saved.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon"><Heart /></EmptyMedia>
            <EmptyTitle>Nothing saved yet</EmptyTitle>
            <EmptyDescription>Tap the heart on any product to keep it here.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent><Button asChild><Link href="/products">Browse products</Link></Button></EmptyContent>
        </Empty>
      ) : (
        // "stagger" makes the cards appear one after another
        <div className="stagger grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
          {saved.map((p) => <ProductCard key={p.id} product={p} shopName={shopName(p.shopId)} />)}
        </div>
      )}
    </div>
  );
}
