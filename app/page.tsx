// Home page: hero, shop ticker, newest products, how it works, announcements, categories and shops.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Coffee, Shirt, Palette, Gem, PencilRuler, Wrench, Megaphone, ArrowRight, MapPin } from "lucide-react";
import { getProducts, getShops, getAnnouncements } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { ProductCard, ProductCardSkeleton } from "@/components/product-card";
import { CountUp } from "@/components/count-up";
import { ShopTicker } from "@/components/shop-ticker";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from "@/components/ui/carousel";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { Product, Shop, Announcement } from "@/lib/types";

// Each category gets an icon and one of our three brand colors
const categories = [
  { name: "Food", icon: Coffee, color: "bg-accent text-accent-foreground" },
  { name: "Clothing", icon: Shirt, color: "bg-brand text-brand-foreground" },
  { name: "Crafts", icon: Palette, color: "bg-lagoon text-lagoon-foreground" },
  { name: "Accessories", icon: Gem, color: "bg-accent text-accent-foreground" },
  { name: "School Supplies", icon: PencilRuler, color: "bg-brand text-brand-foreground" },
  { name: "Services", icon: Wrench, color: "bg-lagoon text-lagoon-foreground" },
];

// The three steps of ordering
const steps = [
  { title: "Find it", body: "Browse food, merch, crafts and services from verified student sellers." },
  { title: "Order it", body: "Pick a pickup point and time. Pay cash, GCash or Maya." },
  { title: "Pick it up", body: "Meet your seller at school or any spot you agree on, and track your order until it's ready." },
];

// Photos that float in the hero
const heroPhotos = [
  { src: "/images/products/banana-bread.jpg", className: "left-0 top-6 w-40 md:w-48 [--tilt:-6deg]", delay: "" },
  { src: "/images/products/tote-bag.jpg", className: "right-4 top-12 w-36 md:w-44 [--tilt:5deg]", delay: "delay-1" },
  { src: "/images/products/maroon-hoodie.jpg", className: "bottom-0 left-1/4 w-40 md:w-48 [--tilt:3deg]", delay: "delay-2" },
];

// The home page component
export default function HomePage() {
  // Who is logged in (changes the hero buttons)
  const { user } = useAuth();
  // Data the page shows, plus "loading" while it's being fetched
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);

  // Load everything the home page shows
  useEffect(() => {
    // Fetch products, shops and announcements at the same time, then save them all at once
    Promise.all([getProducts(), getShops(), getAnnouncements()]).then(([p, s, a]) => {
      setProducts(p); setShops(s); setAnnouncements(a); setLoading(false);
    });
  }, []);

  // Newest 10 products first
  const newest = [...products].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 10);
  // Helpers: shop name from its id, and how many items are in a category
  const shopName = (id: string) => shops.find((s) => s.id === id)?.name;
  const countIn = (category: string) => products.filter((p) => p.category === category).length;

  // Outline-button style that's readable on the maroon hero
  const outlineOnMaroon = "border-brand-foreground/40 bg-transparent text-brand-foreground hover:bg-brand-foreground/10 hover:text-brand-foreground";

  return (
    <div className="flex flex-col gap-16">
      {/* Hero: colorful intro with floating product photos */}
      <section className="relative -mt-2 overflow-hidden rounded-3xl bg-brand px-6 py-12 text-brand-foreground md:px-12 md:py-16">
        {/* Soft color blobs that slowly drift */}
        <div aria-hidden className="float-slow absolute -right-16 -top-16 size-72 rounded-full bg-accent/40 blur-3xl" />
        <div aria-hidden className="float-slow delay-2 absolute -bottom-24 left-1/3 size-72 rounded-full bg-black/25 blur-3xl" />

        <div className="relative grid items-center gap-10 lg:grid-cols-[1.2fr_1fr]">
          <div className="flex flex-col gap-5 animate-in fade-in slide-in-from-bottom-4 duration-700">
            {/* Main headline */}
            <h1 className="font-display text-4xl font-bold leading-[1.05] md:text-6xl">
              {/* "by students" gets a marigold underline that grows in (plain CSS, see .hero-underline) */}
              Made and sold <span className="hero-underline whitespace-nowrap text-accent">by students</span>
            </h1>
            <p className="max-w-xl text-brand-foreground/80 md:text-lg">
              Order from student-run shops and meet up at your school or anywhere that works for you and your seller.
            </p>
            {/* Buttons: Start shopping + one that depends on who's logged in */}
            <div className="flex flex-wrap gap-3 pt-1">
              <Button asChild size="lg" variant="secondary" className="group">
                <Link href="/products">Start shopping <ArrowRight data-icon="inline-end" className="transition group-hover:translate-x-1" /></Link>
              </Button>
              {/* Admins get the admin panel, sellers their dashboard, logged-out visitors a Log in button (logged-in buyers get nothing extra) */}
              {user?.role === "admin" ? (
                <Button asChild size="lg" variant="outline" className={outlineOnMaroon}><Link href="/admin">Open admin panel</Link></Button>
              ) : user?.role === "seller" ? (
                <Button asChild size="lg" variant="outline" className={outlineOnMaroon}><Link href="/seller">Seller dashboard</Link></Button>
              ) : !user && (
                <Button asChild size="lg" variant="outline" className={outlineOnMaroon}><Link href="/login">Log in</Link></Button>
              )}
            </div>

            {/* Live numbers, told as a sentence */}
            <p className="pt-2 text-sm text-brand-foreground/75">
              {/* CountUp animates the numbers from 0, e.g. "12 student sellers selling 40 items" */}
              {loading ? "Loading shops..." : <><span className="font-semibold text-accent"><CountUp to={shops.length} /> student sellers</span> selling <span className="font-semibold text-accent"><CountUp to={products.length} /> items</span> right now.</>}
            </p>
          </div>

          {/* Floating photo collage (desktop + tablet) */}
          <div aria-hidden className="relative hidden h-80 sm:block lg:h-96">
            {/* Three tilted product photos that float up and down */}
            {heroPhotos.map((p) => (
              // Each photo has its own position, size and tilt (--tilt) from heroPhotos, and starts floating at a different time (delay)
              <div key={p.src} className={cn("float-slow absolute aspect-square overflow-hidden rounded-2xl border-4 border-brand-foreground/90 shadow-2xl", p.className, p.delay)}>
                <Image src={p.src} alt="" fill sizes="200px" className="object-cover" />
              </div>
            ))}
            {/* "Pick up" sticker floating with the photos */}
            <span className="float-slow delay-1 absolute bottom-10 right-4 flex items-center gap-1.5 rounded-full bg-lagoon px-4 py-2 font-display text-sm font-bold shadow-lg"><MapPin className="size-4" /> Pick up</span>
          </div>
        </div>
      </section>

      {/* Shop names that drift sideways; drag or swipe to move them */}
      {shops.length > 0 && <ShopTicker shops={shops} />}

      {/* Newest products: swipe or use the arrows */}
      <section className="reveal flex flex-col gap-5">
        {/* Section title on the left, "See all" link on the right */}
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl font-bold">Fresh drops</h2>
            <p className="text-muted-foreground">The newest items from student sellers</p>
          </div>
          <Button asChild variant="ghost" className="group">
            <Link href="/products">See all <ArrowRight data-icon="inline-end" className="transition group-hover:translate-x-1" /></Link>
          </Button>
        </div>
        {/* While loading: gray placeholder cards. After: the swipeable carousel */}
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:mx-12 md:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => <ProductCardSkeleton key={i} />)}
          </div>
        ) : (
          // dragFree lets a swipe glide past several cards; the arrows only show from tablet size up
          <Carousel opts={{ align: "start", dragFree: true }} className="md:mx-12">
            <CarouselContent className="stagger">
              {newest.map((p) => (
                <CarouselItem key={p.id} className="basis-1/2 md:basis-1/3 lg:basis-1/4">
                  <ProductCard product={p} shopName={shopName(p.shopId)} />
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="hidden md:flex" />
            <CarouselNext className="hidden md:flex" />
          </Carousel>
        )}
      </section>

      {/* Announcements from the admin */}
      {announcements.length > 0 && (
        <section className="reveal flex flex-col gap-3 rounded-2xl bg-accent/15 p-6 md:p-8">
          <h2 className="flex items-center gap-2 font-display text-2xl font-bold">
            <Megaphone className="text-primary" /> Announcements
          </h2>
          {/* One row per announcement: date on the left, title and text on the right */}
          {announcements.map((a) => (
            <article key={a.id} className="grid gap-1 border-t border-accent/40 pt-3 first-of-type:border-0 first-of-type:pt-0 sm:grid-cols-[7rem_1fr] sm:gap-4">
              {/* Date like "Nov 24"; dateTime keeps the full date for screen readers and search engines */}
              <time dateTime={a.createdAt} className="text-sm font-medium text-primary tabular-nums">
                {new Date(a.createdAt).toLocaleDateString("en-PH", { month: "short", day: "numeric" })}
              </time>
              <div>
                <p className="font-semibold">{a.title}</p>
                <p className="text-sm text-muted-foreground">{a.body}</p>
              </div>
            </article>
          ))}
        </section>
      )}

      {/* How it works: three steps on one line. Each step gets the same marker,
          and the line between markers shows the order (on phones it runs top to bottom). */}
      <section className="reveal flex flex-col gap-8">
        <h2 className="font-display text-3xl font-bold">How it works</h2>
        {/* The steps as a numbered list (good for screen readers) */}
        <ol className="relative grid gap-8 md:grid-cols-3 md:gap-6">
          {steps.map(({ title, body }, i) => (
            <li key={title} className="group relative flex gap-4 md:flex-col md:gap-5">
              {/* line to the next step: downward on phones, sideways from tablet up.
                  On wider screens the last step's line keeps going to the end of the row. */}
              <span aria-hidden className={cn(
                "absolute left-[11px] top-6 h-[calc(100%+0.5rem)] w-0.5 bg-border md:left-6 md:top-[11px] md:h-0.5",
                i < steps.length - 1 ? "md:w-full" : "hidden md:block md:w-[calc(100%-1.5rem)]"
              )} />
              {/* The round marigold marker for each step (fills in on hover) */}
              <span className="relative z-10 grid size-6 shrink-0 place-items-center rounded-full border-2 border-accent bg-background transition duration-300 group-hover:scale-110 group-hover:bg-accent">
                <span className="size-2 rounded-full bg-accent" />
              </span>
              {/* Step title and text; screen readers also hear "Step 1:" etc. */}
              <div className="flex flex-col gap-2 md:pr-6">
                <h3 className="font-display text-2xl font-bold">
                  <span className="sr-only">Step {i + 1}: </span>{title}
                </h3>
                <p className="max-w-xs text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Big tilted band of words that scrolls sideways */}
      <div aria-hidden className="overflow-hidden py-6">
      <section className="relative -mx-6 -rotate-2 overflow-hidden bg-accent py-4 shadow-lg">
        {/* Two copies of the words, so the scrolling loops with no gap */}
        <div className="marquee flex w-max items-center gap-8 font-display text-3xl font-bold uppercase md:text-5xl">
          {[0, 1].map((copy) => (
            <div key={copy} className="flex items-center gap-8">
              {["Ube pandesal", "Ukay finds", "Tutoring", "Stickers", "Crochet", "Merch", "Printing", "Turon"].map((w, i) => (
                <span key={w} className="flex items-center gap-8">
                  {/* Every other word is outlined instead of filled (.text-outline in globals.css) */}
                  <span className={i % 2 ? "text-outline" : "text-brand"}>{w}</span>
                  {/* Small lagoon diamond between words */}
                  <span className="size-3 rotate-45 rounded-[3px] bg-lagoon" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </section>
      </div>

      {/* Category shortcuts: one row you can scroll sideways on phones */}
      <section className="reveal flex flex-col gap-4">
        <h2 className="font-display text-3xl font-bold">Browse by category</h2>
        {/* ScrollArea gives the row a thin custom scrollbar; on big screens it's a 6-column grid instead */}
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex gap-3 pb-4 lg:grid lg:grid-cols-6">
            {/* One colored tile per category; links to the catalog with that filter */}
            {categories.map(({ name, icon: Icon, color }) => (
              <Link
                key={name}
                href={`/products?category=${encodeURIComponent(name)}`}
                className={cn("hover-wiggle flex w-36 shrink-0 flex-col gap-6 rounded-2xl p-4 transition duration-300 hover:-translate-y-1 hover:shadow-lg lg:w-auto", color)}
              >
                <Icon className="size-7" />
                <span className="flex flex-col">
                  <span className="font-display font-semibold">{name}</span>
                  {/* How many products are in this category */}
                  <span className="text-xs opacity-75">{loading ? " " : `${countIn(name)} items`}</span>
                </span>
              </Link>
            ))}
          </div>
          <ScrollBar orientation="horizontal" />
        </ScrollArea>
      </section>

      {/* Individual sellers: students selling as themselves, shown with their photo */}
      <section className="reveal flex flex-col gap-4">
        <div>
          <h2 className="font-display text-3xl font-bold">Meet the sellers</h2>
          <p className="text-muted-foreground">No shop name needed. These students sell on their own.</p>
        </div>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {loading
            // Placeholders while loading, then one photo card per individual seller
            ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="aspect-[3/4] rounded-2xl" />)
            : shops.filter((s) => s.kind === "personal").map((s) => (
              <Link key={s.id} href={`/shops/${s.id}`}
                className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-2xl bg-muted">
                {/* The seller's photo fills the card and zooms a little on hover */}
                {s.logo && <Image src={s.logo} alt={s.name} fill sizes="(min-width: 768px) 25vw, 50vw" className="object-cover transition duration-500 group-hover:scale-105" />}
                {/* dark fade at the bottom so the white text stays readable on any photo */}
                <span aria-hidden className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                {/* Name and category on top of the photo */}
                <span className="relative flex flex-col gap-0.5 p-4 text-white">
                  <span className="font-display text-lg font-semibold leading-tight">{s.name}</span>
                  <span className="text-sm text-white/80">{s.category}</span>
                </span>
              </Link>
            ))}
        </div>
      </section>

      {/* Named student shops */}
      <section className="reveal flex flex-col gap-4">
        <h2 className="font-display text-3xl font-bold">Student shops</h2>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {loading
            // Placeholders while loading, then one row per named shop
            ? Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)
            : shops.filter((s) => s.kind !== "personal").map((s) => (
              <Link
                key={s.id}
                href={`/shops/${s.id}`}
                className="group flex min-w-0 items-center gap-3 rounded-2xl border bg-card p-4 transition duration-300 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md"
              >
                {/* Shop logo in a marigold ring (initials if there's no logo), then the name and category */}
                <Avatar className="size-12 ring-2 ring-accent transition group-hover:ring-primary">
                  <AvatarImage src={s.logo} alt="" />
                  <AvatarFallback>{s.name.slice(0, 2)}</AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-col">
                  <span className="truncate font-display font-semibold group-hover:text-primary">{s.name}</span>
                  <span className="text-sm text-muted-foreground">{s.category}</span>
                </div>
                <ArrowRight className="ml-auto size-4 text-muted-foreground transition group-hover:translate-x-1 group-hover:text-primary" />
              </Link>
            ))}
        </div>
      </section>

      {/* Call to action for sellers */}
      <section className="reveal relative overflow-hidden rounded-3xl bg-lagoon px-6 py-10 text-lagoon-foreground md:px-12">
        <div aria-hidden className="float-slow absolute -right-10 -top-10 size-56 rounded-full bg-accent/40 blur-3xl" />
        <div className="relative flex flex-col items-start gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold">Got a side hustle?</h2>
            <p className="text-lagoon-foreground/85">Sell as yourself or open a shop. Verified with your student ID, free to use.</p>
          </div>
          {/* Goes to the "Sell on KampusMart" page */}
          <Button asChild size="lg" variant="secondary" className="group">
            <Link href="/sell">Start selling <ArrowRight data-icon="inline-end" className="transition group-hover:translate-x-1" /></Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
