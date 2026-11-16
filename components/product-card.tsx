// components/product-card.tsx
// One product tile (photo, shop, name, price) that links to its details page.
// Reused on the home, catalog, shop and wishlist pages.
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import type { Product } from "@/lib/types";

export function ProductCard({ product, shopName }: { product: Product; shopName?: string }) {
  return (
    // The whole card is one link to /products/<id>
    <Link href={`/products/${product.id}`} className="group flex flex-col gap-2">
        
      {/* Square photo area; next/image resizes and lazy-loads the photo */}
      <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
        <Image src={product.photos[0]} alt={product.name} fill className="object-cover" />
        {/* Show "Sold out" automatically when stock runs out */}
        {product.stock === 0 && <Badge variant="secondary" className="absolute left-2 top-2">Sold out</Badge>}
      </div>

      {/* Text under the photo */}
      {shopName && <p className="font-display text-sm text-primary">{shopName}</p>}
      <p className="font-medium group-hover:underline">{product.name}</p>
      <p className="font-semibold">₱{product.price.toLocaleString()}</p>
    </Link>
  );
}