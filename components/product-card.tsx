// One product tile (photo, shop, name, price) that links to its details page.
// Reused on the home, catalog, shop and wishlist pages.
"use client";

import Link from "next/link";
import Image from "next/image";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth-context";
import { useWishlist } from "@/lib/wishlist";
import { useRequireLogin } from "@/lib/require-login";
import { cn } from "@/lib/utils";
import { stockText } from "@/lib/format";
import type { Product } from "@/lib/types";

// product = which product to show, shopName = optional shop label
export function ProductCard({ product, shopName }: { product: Product; shopName?: string }) {
  // Wishlist helpers and the "you need to log in" check
  const { has, toggle } = useWishlist();
  const requireLogin = useRequireLogin();
  // Admins don't have a wishlist, so the heart is hidden for them
  const { user } = useAuth();
  // Is it already in the wishlist? (fills the heart)
  const saved = has(product.id);

  return (
    // The card is a link to /products/<id>. The heart sits on top of it as a separate button
    // (a button can't go inside a link). The card lifts a little on hover.
    <div
      // Move the spotlight glow to where the mouse is
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
      className="spotlight group relative h-full rounded-xl border bg-card transition duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10"
    >
      {/* The clickable part: photo + text. focus-visible shows a ring when you Tab to it with the keyboard */}
      <Link href={`/products/${product.id}`} className="flex h-full flex-col gap-2 rounded-xl p-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        {/* Square photo area; next/image resizes and lazy-loads the photo */}
        <div className="@container relative aspect-square overflow-hidden rounded-lg bg-muted">
          {/* fill = cover the square, sizes = tell the browser how wide the photo will be so it downloads a small enough file */}
          <Image
            src={product.photos[0]}
            alt={product.name}
            fill
            sizes="(min-width: 1024px) 270px, (min-width: 768px) 33vw, 50vw"
            className="object-cover transition duration-500 group-hover:scale-105"
          />
          {/* Category tag on the photo */}
          <Badge variant="secondary" className="absolute bottom-2 left-2 bg-background/85 backdrop-blur">{product.category}</Badge>
          {/* Show "Sold out" or "Few left" automatically from the stock ("Fully booked" / "slots left" for services) */}
          {product.stock === 0 ? (
            <Badge variant="destructive" className="absolute left-2 top-2 max-w-[calc(100%-3.5rem)]">{stockText(product.category, 0)}</Badge>
          ) : product.stock <= 5 ? (
            // On very narrow cards (tiny phones) "Only" is dropped so the tag never runs under the heart button
            <Badge className="absolute left-2 top-2 max-w-[calc(100%-3.5rem)] bg-background/90 text-foreground"><span className="hidden @[9rem]:inline">Only&nbsp;</span>{stockText(product.category, product.stock)}</Badge>
          ) : null}
        </div>

        {/* Text under the photo */}
        <div className="flex flex-col gap-0.5 px-1 pb-1">
          {/* Shop name (only on pages that pass one), product name (max 2 lines) and price */}
          {shopName && <p className="truncate font-display text-sm text-primary">{shopName}</p>}
          <p className="line-clamp-2 font-medium">{product.name}</p>
          <p className="font-semibold text-lagoon tabular-nums">₱{product.price.toLocaleString()}</p>
        </div>
      </Link>

      {/* Heart: save to wishlist without opening the product (not shown to admins) */}
      {user?.role !== "admin" && <button
        type="button"
        aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
        aria-pressed={saved}
        // Not logged in -> requireLogin sends them to Login. Logged in -> toggle the heart and show a toast
        onClick={() => requireLogin("save items to your wishlist") && toast(toggle(product.id) ? "Saved to your wishlist" : "Removed from wishlist")}
        className="absolute right-4 top-4 z-10 grid size-8 place-items-center rounded-full bg-background/90 backdrop-blur transition hover:scale-110"
      >
        {/* key changes when saved flips, so React redraws the heart and the "pop" animation plays again */}
        <Heart key={String(saved)} className={cn("size-4", saved ? "pop fill-primary text-primary" : "text-foreground")} />
      </button>}
    </div>
  );
}

// Gray placeholder with the same shape as a card, shown while products load.
export function ProductCardSkeleton() {
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-2">
      <Skeleton className="aspect-square w-full rounded-lg" />
      <Skeleton className="mx-1 h-3 w-1/2" />
      <Skeleton className="mx-1 h-4 w-4/5" />
      <Skeleton className="mx-1 mb-1 h-4 w-1/3" />
    </div>
  );
}
