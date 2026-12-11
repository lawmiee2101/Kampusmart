// The catalog: all approved products, with search, category chips, a price range slider and sorting.
// Opening /products?category=Food or /products?q=tote starts with that filter already applied.
"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";
import { getProducts, getShops } from "@/lib/api";
import { suggestSearch } from "@/lib/format";
import { ProductCard, ProductCardSkeleton } from "@/components/product-card";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription } from "@/components/ui/empty";
import type { Product, Shop } from "@/lib/types";

// The category chips (same six categories as everywhere else)
const categories = ["Food", "Clothing", "Crafts", "Accessories", "School Supplies", "Services"];
// The three sort choices in the Sort dropdown
type Sort = "newest" | "price-asc" | "price-desc";

// Reads ?q= and ?category= from the address. When they change (e.g. a search from the navbar),
// the key changes too, so the catalog starts fresh with the new values.
export default function CatalogPage() {
  return (
    // useSearchParams (reading the address) must sit inside Suspense in Next.js; fallback={null} shows nothing for that split second
    <Suspense fallback={null}>
      <CatalogFromUrl />
    </Suspense>
  );
}

// Reads the address bar and passes the values to the catalog
function CatalogFromUrl() {
  const params = useSearchParams();
  const q = params.get("q") ?? "";
  const cat = params.get("category") ?? "";
  // Only accept a category from the address if it's one of our six (so ?category=junk is ignored)
  return <Catalog key={params.toString()} initialQ={q} initialCategory={categories.includes(cat) ? cat : ""} />;
}

// The actual catalog page
function Catalog({ initialQ, initialCategory }: { initialQ: string; initialCategory: string }) {
  // What the buyer typed or picked
  const [q, setQ] = useState(initialQ);
  const [category, setCategory] = useState(initialCategory);
  const [shopId, setShopId] = useState("all");
  // Price range picked with the two-handle slider. ceiling = most expensive item.
  const [ceiling, setCeiling] = useState(1000);
  const [range, setRange] = useState<[number, number]>([0, 1000]);
  // Left handle at ₱0 or right handle at the top = no limit on that side, so we don't filter by it
  const min = range[0] > 0 ? range[0] : undefined;
  const max = range[1] < ceiling ? range[1] : undefined;
  const [sort, setSort] = useState<Sort>("newest");
  // The matching products to show
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);
  // Every approved product name, for the "Did you mean ...?" suggestion when a search finds nothing
  const [allNames, setAllNames] = useState<string[]>([]);

  // On first load: get the shops (for the seller dropdown) and set up the slider's range
  useEffect(() => {
    getShops().then(setShops);
    // Slider goes from ₱0 to the most expensive product, rounded up to the next ₱50
    getProducts().then((all) => {
      setAllNames(all.map((p) => p.name));
      // e.g. most expensive ₱235 -> slider goes up to ₱250
      const top = Math.ceil(Math.max(50, ...all.map((p) => p.price)) / 50) * 50;
      setCeiling(top);
      setRange([0, top]);
    });
  }, []);

  // Reload the results every time the search, category or max price changes.
  useEffect(() => {
    // "all" sellers means no seller filter; the database (or local list) returns only the matches
    getProducts({ q, category: category || undefined, min, max, shopId: shopId === "all" ? undefined : shopId }).then((list) => {
      setProducts(list);
      setLoading(false);
    });
  }, [q, category, min, max, shopId]);

  // Sort a copy of the results in the chosen order
  const sorted = [...products].sort((a, b) =>
    // Low to high, high to low, or newest first (default)
    sort === "price-asc" ? a.price - b.price : sort === "price-desc" ? b.price - a.price : b.createdAt.localeCompare(a.createdAt)
  );
  // Shop name from its id, and whether any filter is on (shows "Clear filters")
  const shopName = (id: string) => shops.find((s) => s.id === id)?.name;
  const filtering = q.trim() || category || shopId !== "all" || min != null || max != null;
  // A search with no results: suggest the closest product word, e.g. "brwonies" -> "Brownies" (null if nothing is close)
  const suggestion = !loading && products.length === 0 && q.trim() ? suggestSearch(q, allNames) : null;

  return (
    <div className="flex flex-col gap-6">
      {/* Page title */}
      <div className="animate-in fade-in slide-in-from-bottom-2 duration-500">
        <h1 className="font-display text-4xl font-bold md:text-5xl">Shop student-made</h1>
        <p className="text-muted-foreground">Food, merch, crafts and services from fellow Iskolars.</p>
      </div>

      {/* Search + sort */}
      <div className="flex flex-col gap-3 sm:flex-row">
        {/* Search box */}
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input className="h-11 pl-9" placeholder="Search pandesal, tote bags, tutoring..." value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {/* Filter by seller */}
        <Select value={shopId} onValueChange={setShopId}>
          <SelectTrigger className="h-11! sm:w-48" aria-label="Seller"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All sellers</SelectItem>
            {shops.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
          </SelectContent>
        </Select>
        {/* Sort order */}
        <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
          <SelectTrigger className="h-11! sm:w-44" aria-label="Sort by"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">Newest first</SelectItem>
            <SelectItem value="price-asc">Price: low to high</SelectItem>
            <SelectItem value="price-desc">Price: high to low</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Price range: drag either handle, or type exact amounts */}
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center sm:gap-6">
        <span className="shrink-0 text-sm font-medium">Price range</span>
        {/* The two-handle slider */}
        <Slider min={0} max={ceiling} step={5} minStepsBetweenThumbs={1} value={range}
          onValueChange={(v) => setRange([v[0], v[1]])} className="flex-1" />
        {/* Boxes for typing exact amounts */}
        <div className="flex shrink-0 items-center gap-2 text-sm">
          {/* Typing a minimum above the maximum (or the other way) is clamped so the range never flips */}
          <PriceBox label="Minimum price" value={range[0]} onChange={(v) => setRange([Math.min(v, range[1]), range[1]])} />
          <span className="text-muted-foreground">to</span>
          <PriceBox label="Maximum price" value={range[1]} onChange={(v) => setRange([range[0], Math.max(v, range[0])])} />
        </div>
      </div>

      {/* Category chips: pick one; click it again to clear */}
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup type="single" value={category} onValueChange={setCategory} className="flex-wrap" variant="outline" spacing={2}>
          {categories.map((c) => <ToggleGroupItem key={c} value={c} className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">{c}</ToggleGroupItem>)}
        </ToggleGroup>
        {/* "Clear filters" only shows when something is filtered */}
        {filtering && (
          // Reset every filter back to the start
          <Button variant="ghost" size="sm" onClick={() => { setQ(""); setCategory(""); setShopId("all"); setRange([0, ceiling]); }}>
            <X data-icon="inline-start" /> Clear filters
          </Button>
        )}
      </div>

      {/* How many items match */}
      {!loading && <p className="text-sm text-muted-foreground">{sorted.length} item{sorted.length === 1 ? "" : "s"}</p>}

      {/* Results: placeholders while loading, a friendly message if nothing matches, otherwise a grid */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => <ProductCardSkeleton key={i} />)}
        </div>
      ) : sorted.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyTitle>No products match</EmptyTitle>
            {/* Possible typo: offer the closest product word; clicking it searches for that instead */}
            {suggestion ? (
              <EmptyDescription>
                Did you mean{" "}
                <button type="button" onClick={() => setQ(suggestion)} className="font-semibold text-primary underline underline-offset-4 hover:text-primary/80">{suggestion}</button>?
              </EmptyDescription>
            ) : (
              <EmptyDescription>Try another keyword or clear the category filter.</EmptyDescription>
            )}
          </EmptyHeader>
        </Empty>
      ) : (
        // key changes with the filters, so the cards animate in again after every search
        <div key={`${q}|${category}|${shopId}|${sort}`} className="stagger grid grid-cols-2 gap-4 md:grid-cols-3 md:gap-6 lg:grid-cols-4">
          {sorted.map((p) => <ProductCard key={p.id} product={p} shopName={shopName(p.shopId)} />)}
        </div>
      )}
    </div>
  );
}

// A small "₱ [ 120 ]" box that stays in sync with the slider.
function PriceBox({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    // focus-within: the whole box gets a ring while you're typing in it
    <label className="flex h-9 items-center gap-1 rounded-lg border bg-background px-2 focus-within:ring-2 focus-within:ring-ring/40">
      <span className="text-muted-foreground">₱</span>
      {/* value || "" shows an empty box instead of 0, so it's easy to type over */}
      <input aria-label={label} type="number" min={0} value={value || ""} placeholder="0" className="w-14 bg-transparent tabular-nums outline-none"
        onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))} />
    </label>
  );
}
