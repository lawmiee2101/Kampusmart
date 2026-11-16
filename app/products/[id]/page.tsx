// The catalog: all approved products, with search, category chips and a max-price filter.
"use client";

import { useEffect, useState } from "react";
import { getProducts } from "@/lib/api";
import { ProductCard } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import type { Product } from "@/lib/types";

const categories = ["Food", "Clothing", "Crafts", "Accessories", "School Supplies", "Services"];

export default function CatalogPage() {
  // What the buyer typed or picked
  const [q, setQ] = useState("");
  const [category, setCategory] = useState("");
  const [max, setMax] = useState<number | undefined>();
  // The matching products to show
  const [products, setProducts] = useState<Product[]>([]);

  // Reload the results every time the search, category or max price changes.
  useEffect(() => {
    getProducts({ q, category: category || undefined, max }).then(setProducts);
  }, [q, category, max]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-4xl font-bold">Shop student-made</h1>

      {/* Search box */}
      <Input placeholder="Search pandesal, tote bags, tutoring..." value={q} onChange={(e) => setQ(e.target.value)} />

      {/* Category chips: pick one; click it again to clear */}
      <ToggleGroup type="single" value={category} onValueChange={setCategory} className="flex-wrap">
        {categories.map((c) => <ToggleGroupItem key={c} value={c}>{c}</ToggleGroupItem>)}
      </ToggleGroup>

      {/* Max price filter */}
      <Input type="number" placeholder="Max price (₱)" className="max-w-48"
        onChange={(e) => setMax(e.target.value ? Number(e.target.value) : undefined)} />

      {/* Results: a friendly message if nothing matches, otherwise a grid of cards */}
      {products.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No products match</EmptyTitle>
            <EmptyDescription>Try another keyword or clear the category filter.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        // 2 per row on phones, 4 per row on bigger screens
        <div className="grid grid-cols-2 gap-6 md:grid-cols-4">
          {products.map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      )}
    </div>
  );
}