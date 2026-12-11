// One product: photos, price, stock, variants, quantity, add to cart, the shop, and more from the shop.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Heart, MapPin, Minus, Pencil, Plus, ShoppingCart, Store, CalendarCheck } from "lucide-react";
import { toast } from "sonner";
import { getProduct, getProducts, getShop, getPausedShopIds } from "@/lib/api";
import { useCart } from "@/lib/cart-context";
import { useWishlist } from "@/lib/wishlist";
import { useRequireLogin } from "@/lib/require-login";
import { useAuth } from "@/lib/auth-context";
import { isService, stockText } from "@/lib/format";
import { ProductCard } from "@/components/product-card";
import { ReportButton } from "@/components/report-button";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import type { Product, Shop } from "@/lib/types";

// One product's page (/products/<id>)
export default function ProductPage() {
  // The product id from the address, e.g. "p1"
  const { id } = useParams<{ id: string }>();
  // Tools: page navigation, the cart, the wishlist, the "log in first" check, and who is logged in
  const router = useRouter();
  const { add, items } = useCart();
  const { has, toggle } = useWishlist();
  const requireLogin = useRequireLogin();
  const { user } = useAuth();

  // null = no such product
  const [product, setProduct] = useState<Product | null | undefined>(undefined); // undefined = still loading
  // shop = who sells it, more = other items from that shop, photo = which photo is showing, variant/qty = what the buyer picked
  const [shop, setShop] = useState<Shop>();
  const [more, setMore] = useState<Product[]>([]);
  const [photo, setPhoto] = useState(0);
  const [variant, setVariant] = useState<string>();
  const [qty, setQty] = useState(1);
  // true if the seller is suspended (their shop is paused until the admin lifts it)
  const [paused, setPaused] = useState(false);

  // Load the product, then its shop and up to 4 more items from the same shop
  useEffect(() => {
    getProduct(id).then(async (p) => {
      // Not found: save null so the page shows "Product not found"
      setProduct(p ?? null);
      if (!p) return;
      // Pre-select the first option (e.g. "Small") if the product has options
      setVariant(p.variants?.[0]);
      setShop(await getShop(p.shopId));
      setPaused((await getPausedShopIds()).includes(p.shopId));
      setMore((await getProducts({ shopId: p.shopId })).filter((x) => x.id !== p.id).slice(0, 4));
    });
  }, [id]);

  // Loading placeholders
  if (product === undefined) {
    return (
      <div className="grid gap-8 md:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-2xl" />
        <div className="flex flex-col gap-4">
          <Skeleton className="h-5 w-32" /><Skeleton className="h-10 w-3/4" /><Skeleton className="h-8 w-24" /><Skeleton className="h-24 w-full" />
        </div>
      </div>
    );
  }

  // No such product (or not approved yet): show a message
  if (product === null || product.status !== "approved") {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyTitle>Product not found</EmptyTitle>
          <EmptyDescription>It may have been removed by the seller.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><Button asChild><Link href="/products">Back to shop</Link></Button></EmptyContent>
      </Empty>
    );
  }

  // Handy values for the buttons below
  const soldOut = product.stock === 0;
  // How many of this product are already in the cart (all options together, since they share one stock)
  const inCart = items.filter((i) => i.productId === product.id).reduce((n, i) => n + i.quantity, 0);
  // How many more can still be added; 0 = the cart already holds all the stock
  const left = Math.max(0, product.stock - inCart);
  const cartFull = !soldOut && left === 0;
  // Services (tutoring, layouts) are booked by the slot, so they get booking words instead of shopping words
  const service = isService(product.category);
  const saved = has(product.id);
  // Sellers can't buy from their own shop, so they get a "manage it" button instead
  const isOwn = !!user && shop?.ownerId === user.id;
  // Admins run the marketplace, they don't shop in it, so they get no cart, quantity or wishlist buttons
  const isAdmin = user?.role === "admin";
  // Can't be ordered right now: the seller removed it, or the seller's shop is paused (suspended)
  const unavailable = product.status !== "approved" || paused;

  // Add to cart (asks to log in first), then show a toast with a "View cart" shortcut
  function addToCart() {
    if (!requireLogin("add items to your cart")) return;
    // Never put more in the cart than the seller has (counting what's already in it)
    if (qty > left) {
      toast.error(left > 0 ? `Only ${left} more can be added. The rest are already in your cart.` : `All ${product!.stock} are already in your cart.`);
      return;
    }
    // Add this product, with the chosen quantity and option, to the cart
    add({ productId: product!.id, quantity: qty, variant });
    // Back to 1 for the next add
    setQty(1);
    toast.success(service ? `${product!.name} added. Pick your session time at checkout.` : `Added ${qty} × ${product!.name} to your cart`, {
      // The toast gets a button that opens the cart
      action: { label: "View cart", onClick: () => router.push("/cart") },
    });
  }

  return (
    <div className="flex flex-col gap-14">
      <div className="flex flex-col gap-6">
        {/* Back to the catalog */}
        <Button asChild variant="ghost" className="self-start">
          <Link href="/products"><ArrowLeft data-icon="inline-start" /> All products</Link>
        </Button>

        <div className="grid gap-8 md:grid-cols-2 md:gap-12">
          {/* Photos */}
          <div className="flex flex-col gap-3 animate-in fade-in zoom-in-95 duration-500">
            <div className="relative aspect-square overflow-hidden rounded-2xl bg-muted">
              {/* Big photo; key={photo} makes it fade in again when you switch photos */}
              <Image key={photo} src={product.photos[photo]} alt={product.name} fill priority
                sizes="(min-width: 768px) 50vw, 100vw" className="object-cover animate-in fade-in duration-300" />
            </div>
            {/* Thumbnails to switch photos (only if there are 2 or more) */}
            {product.photos.length > 1 && (
              <div className="flex gap-2">
                {product.photos.map((src, i) => (
                  // The picked thumbnail gets a maroon border; the others are faded until hovered
                  <button key={src} onClick={() => setPhoto(i)} aria-label={`Photo ${i + 1}`}
                    className={cn("relative size-16 overflow-hidden rounded-lg border-2 transition", i === photo ? "border-primary" : "border-transparent opacity-70 hover:opacity-100")}>
                    <Image src={src} alt="" fill sizes="64px" className="object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Details */}
          <div className="flex flex-col gap-5 animate-in fade-in slide-in-from-right-4 duration-500">
            <div className="flex flex-wrap gap-2">
              {/* Category + stock badge */}
              <Badge variant="secondary">{product.category}</Badge>
              {soldOut ? <Badge variant="destructive">{stockText(product.category, 0)}</Badge>
                : product.stock <= 5 ? <Badge className="bg-accent text-accent-foreground">Only {stockText(product.category, product.stock)}</Badge>
                : <Badge variant="outline">{service ? `${product.stock} slots open` : `${product.stock} in stock`}</Badge>}
            </div>
            {/* Name, price and description */}
            <h1 className="font-display text-3xl font-bold md:text-4xl">{product.name}</h1>
            <p className="font-display text-3xl font-bold text-lagoon">₱{product.price.toLocaleString()}</p>
            <p className="text-muted-foreground">{product.description}</p>

            {/* Variants */}
            {product.variants && product.variants.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium">{service ? "Choose one" : "Option"}</span>
                <div className="flex flex-wrap gap-2">
                  {product.variants.map((v) => (
                    // The picked option is a filled button, the others are outlined
                    <Button key={v} size="sm" variant={v === variant ? "default" : "outline"} onClick={() => setVariant(v)}>{v}</Button>
                  ))}
                </div>
              </div>
            )}

            {/* Admin: no buying or saving, just a shortcut to the Listings page where products are reviewed */}
            {isAdmin ? (
              <div className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4">
                <p className="text-sm text-muted-foreground">You&apos;re viewing this as the admin. Buyers see Add to cart and the wishlist heart here.</p>
                <Button asChild size="lg" variant="outline" className="self-start">
                  <Link href="/admin/listings">Review in Listings</Link>
                </Button>
              </div>
            ) : isOwn ? (
            /* The seller's own product: no buying, just a shortcut to manage it */
              <div className="flex flex-col gap-3 rounded-2xl border bg-muted/40 p-4">
                <p className="text-sm text-muted-foreground">This is your product. Buyers see an Add to cart button here.</p>
                <Button asChild size="lg" variant="outline" className="self-start">
                  <Link href="/seller/products"><Pencil data-icon="inline-start" /> Manage in My shop</Link>
                </Button>
              </div>
            ) : unavailable ? (
            /* Removed by the seller, or the shop is paused: no buying, just say why */
              <div className="flex flex-col gap-1 rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
                <p className="font-medium text-destructive">{paused ? "This shop is paused" : "No longer available"}</p>
                <p className="text-sm text-muted-foreground">{paused ? "The seller can't take new orders right now. Check back later or browse other shops." : "The seller removed this listing, so it can't be ordered anymore."}</p>
              </div>
            ) : (
            /* Quantity + buttons */
            <div className="flex flex-wrap items-center gap-3">
              {/* Quantity stepper (can't go below 1 or above the stock). For services it counts sessions */}
              <div className="flex items-center rounded-lg border" aria-label={service ? "Number of sessions" : "Quantity"}>
                <Button variant="ghost" size="icon-lg" aria-label="Less" disabled={qty <= 1} onClick={() => setQty(qty - 1)}><Minus /></Button>
                <span className="w-10 text-center font-semibold tabular-nums">{qty}</span>
                <Button variant="ghost" size="icon-lg" aria-label="More" disabled={qty >= left} onClick={() => setQty(qty + 1)}><Plus /></Button>
              </div>
              {/* Add to cart (locked once the cart holds all the stock) */}
              <Button size="lg" className="h-10 flex-1 hover-wiggle" disabled={soldOut || cartFull} onClick={addToCart}>
                {service ? <CalendarCheck data-icon="inline-start" /> : <ShoppingCart data-icon="inline-start" />}
                {soldOut ? stockText(product.category, 0) : cartFull ? "All in your cart" : service ? "Book a slot" : "Add to cart"}
              </Button>
              {/* Wishlist heart */}
              <Button size="icon-lg" variant="outline" className="size-10" aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                onClick={() => requireLogin("save items to your wishlist") && toast(toggle(product.id) ? "Saved to your wishlist" : "Removed from wishlist")}>
                {/* key replays the pop animation each time the heart is toggled */}
                <Heart key={String(saved)} className={cn("pop", saved && "fill-primary text-primary")} />
              </Button>
              {/* How many are already in the cart, so the buyer knows why the limit is lower */}
              {inCart > 0 && !soldOut && (
                <p className="w-full text-sm text-muted-foreground">
                  {inCart} already in your <Link href="/cart" className="underline underline-offset-2">cart</Link>. {cartFull ? "That's all the seller has." : `You can add ${left} more.`}
                </p>
              )}
            </div>
            )}

            {/* Services: say how booking works, since there's nothing to pick up */}
            {service && !isAdmin && !isOwn && (
              <p className="flex items-start gap-2 rounded-xl bg-lagoon/10 p-3 text-sm">
                <CalendarCheck className="mt-0.5 size-4 shrink-0 text-lagoon" />
                <span>You&apos;ll choose the session time and place, or an online meeting, at checkout. The seller confirms it with you.</span>
              </p>
            )}

            {/* The shop */}
            {shop && (
              <Link href={`/shops/${shop.id}`} className="group flex items-center gap-3 rounded-2xl border bg-card p-4 transition hover:border-primary/40 hover:shadow-md">
                {/* Shop logo (or its first 2 letters), name, and where it does pickups */}
                <Avatar className="size-12 ring-2 ring-accent">
                  <AvatarImage src={shop.logo} alt="" />
                  <AvatarFallback>{shop.name.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col">
                  <span className="flex items-center gap-1 text-xs text-muted-foreground"><Store className="size-3" /> Sold by</span>
                  <span className="truncate font-display font-semibold group-hover:text-primary">{shop.name}</span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground"><MapPin className="size-3" /> {shop.pickupPoints.join(" · ")}</span>
                </div>
              </Link>
            )}
            {/* Report this product to the admin */}
            <ReportButton type="product" id={product.id} name={product.name} className="self-start px-0 text-muted-foreground" />
          </div>
        </div>
      </div>

      {/* More from this shop */}
      {more.length > 0 && shop && (
        <section className="reveal flex flex-col gap-4">
          <h2 className="font-display text-2xl font-bold">More from {shop.name}</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-6">
            {more.map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      )}
    </div>
  );
}
