// The top navigation bar. Shows different links for buyers, sellers and admins,
// a search box, light/dark switch and cart, and turns into a slide-in menu on phones.
"use client";

// Tools from Next.js, icons, shadcn parts and our own helpers
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { ShoppingCart, Menu, Search, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme-toggle";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { useRequireLogin } from "@/lib/require-login";
import { useOrderAlerts } from "@/lib/notifications";

// Small number bubble next to a link (e.g. "2 order updates")
function Count({ n, label }: { n: number; label: string }) {
  if (n <= 0) return null;
  {/* "pop" plays a small bounce when the number appears */}
  return <span aria-label={`${n} ${label}${n === 1 ? "" : "s"}`} className="pop ml-1.5 inline-grid min-w-5 place-items-center rounded-full bg-accent px-1.5 text-xs font-bold text-accent-foreground">{n}</span>;
}

// The page links. Used twice: in the desktop bar and in the phone menu.
function NavLinks() {
  const { user } = useAuth();
  const path = usePathname();
  // How many order updates to show in the little badges
  const { buyerUpdates, sellerNew } = useOrderAlerts(user);
  // Underline the link for the page you're on (exact page or its sub-pages)
  const link = (href: string, label: string, badge?: React.ReactNode) => (
    <Link
      href={href}
      // aria-current="page" marks the current page; the classes then make it maroon with a marigold underline
      aria-current={path === href || path.startsWith(href + "/") ? "page" : undefined}
      // The underline (after:) starts at width 0 and grows on hover or on the current page
      className="relative flex w-fit items-center whitespace-nowrap transition-colors hover:text-primary aria-[current=page]:text-primary after:absolute after:-bottom-1 after:left-0 after:h-0.5 after:w-full after:origin-left after:scale-x-0 after:rounded-full after:bg-accent after:transition-transform hover:after:scale-x-100 aria-[current=page]:after:scale-x-100"
    >
      {label}{badge}
    </Link>
  );
  return (
    <>
      {/* Shop and About are shown to everyone */}
      {link("/products", "Shop")}
      {/* Buyer links: buyers AND sellers (a seller is a buyer who also has a shop) */}
      {user && user.role !== "admin" && link("/orders", "My orders", <Count n={buyerUpdates} label="order update" />)}
      {user && user.role !== "admin" && link("/wishlist", "Wishlist")}
      {/* Seller-only and admin-only links */}
      {user?.role === "seller" && link("/seller", "My shop", <Count n={sellerNew} label="new order" />)}
      {user?.role !== "seller" && user?.role !== "admin" && link("/sell", "Sell")}
      {user?.role === "admin" && link("/admin", "Admin")}
      {link("/about", "About")}
    </>
  );
}

// Search box: sends you to the Shop page with your words filled in
function NavSearch({ onDone, className }: { onDone?: () => void; className?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  return (
    // Pressing Enter goes to /products?q=what+you+typed (empty search = all products), then closes the menu
    <form role="search" className={className} onSubmit={(e) => {
      e.preventDefault();
      router.push(q.trim() ? `/products?q=${encodeURIComponent(q.trim())}` : "/products");
      setQ(""); onDone?.();
    }}>
      {/* The label wraps the icon and the box; "Search products" is hidden but read out by screen readers */}
      <label className="relative block">
        <span className="sr-only">Search products</span>
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search products" className="h-9 pl-9" />
      </label>
    </form>
  );
}

// The navbar itself (added once in app/layout.tsx, so it's on every page)
export function Navbar() {
  const { user, logout } = useAuth();
  const { count } = useCart(); // number of items in the cart, for the badge
  const requireLogin = useRequireLogin();
  const path = usePathname();
  // Is the phone menu open?
  const [menuOpen, setMenuOpen] = useState(false);
  // Close the phone menu whenever the page changes
  const [lastPath, setLastPath] = useState(path);
  if (path !== lastPath) { setLastPath(path); setMenuOpen(false); }

  return (
    // Sticky header: stays on top while scrolling and blurs the page behind it
    <header style={{ viewTransitionName: "site-header" }} className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur-md transition-shadow duration-300 [[data-scrolled]_&]:shadow-md [[data-scrolled]_&]:shadow-primary/5">
      <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 transition-[padding] duration-300 sm:gap-6 [[data-scrolled]_&]:py-2">
        {/* Logo: icon + name, goes back to the home page */}
        {/* On desktop the logo and the right side take equal space, so the links sit in the true center */}
        <div className="flex shrink-0 lg:min-w-max lg:flex-1 lg:basis-0">
        {/* The logo leans and grows a little on hover */}
        <Link href="/" className="group flex shrink-0 items-center gap-2 font-display text-xl font-bold text-brand dark:text-primary sm:text-2xl">
          {/* Two logo files: maroon shows in light mode, marigold in dark mode */}
          <Image src="/images/kampusmart_logo.png" alt="" width={40} height={37} priority className="h-auto w-9 transition duration-500 group-hover:-rotate-12 group-hover:scale-110 dark:hidden sm:w-10" />
          <Image src="/images/kampusmart_logo_marigold.png" alt="" width={40} height={37} priority className="hidden h-auto w-9 transition duration-500 group-hover:-rotate-12 group-hover:scale-110 dark:block sm:w-10" />
          KampusMart
        </Link>
        </div>

        {/* Desktop links: hidden on phones and tablets, shown from 1024px wide (lg) */}
        <div className="hidden shrink-0 justify-center gap-5 text-sm font-medium lg:flex xl:gap-7"><NavLinks /></div>

        {/* Right side */}
        <div className="ml-auto flex items-center justify-end gap-1 sm:gap-2 lg:ml-0 lg:flex-1 lg:basis-0">
          {/* Search icon (opens the Shop). The full search box lives in the phone menu and on the Shop page,
              because the navbar never gets wider than max-w-6xl and a box here squeezed the logo on wide screens. */}
          <Button asChild variant="ghost" size="icon-lg" className="hidden lg:inline-flex" aria-label="Search products">
            <Link href="/products"><Search /></Link>
          </Button>
          {/* On very small phones (under 380px) there's no room, so the dark mode button moves into the menu */}
          <ThemeToggle className="max-[379px]:hidden" />
          {/* Logged-out visitors are asked to log in before the cart opens. Admins don't buy, so no cart for them. */}
          {user?.role !== "admin" && <Button variant="ghost" asChild aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}>
            {/* Clicking Cart while logged out sends them to Login instead */}
            <Link href="/cart" onClick={(e) => { if (!requireLogin("view your cart", "/cart")) e.preventDefault(); }}>
              <ShoppingCart data-icon="inline-start" />
              <span className="hidden sm:inline">Cart</span>
              {/* Item count; key={count} replays the pop animation each time it changes */}
              {count > 0 && <Badge key={count} className="pop">{count}</Badge>}
            </Link>
          </Button>}

          {/* Logged in: account + log out buttons. Logged out: log in button */}
          {user ? (
            <>
              {/* Who is logged in; goes to their account page */}
              <Button asChild variant="ghost" className="hidden lg:inline-flex" aria-label="My account">
                <Link href="/account"><UserRound data-icon="inline-start" /><span className="hidden max-w-28 truncate xl:inline">{user.name.split(" ")[0]}</span></Link>
              </Button>
              {/* Log out button (hidden on phones, where it's in the menu instead) */}
              <Button variant="outline" onClick={logout} className="hidden sm:inline-flex">Log out</Button>
            </>
          ) : (
            <Button asChild className="hidden sm:inline-flex"><Link href="/login">Log in</Link></Button>
          )}

          {/* Phone/tablet menu: the menu icon opens a panel that slides in from the side */}
          <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon-lg" className="lg:hidden" aria-label="Open menu"><Menu /></Button>
            </SheetTrigger>
            {/* Inside the phone menu: who's signed in, search, links, log in/out */}
            <SheetContent>
              <SheetTitle className="px-4 pt-4 font-display text-xl">Menu</SheetTitle> {/* required for screen readers */}
              {user && (
                <p className="px-4 text-sm text-muted-foreground">
                  Signed in as {user.name} <Badge variant="outline" className="capitalize">{user.role}</Badge>
                </p>
              )}
              <NavSearch className="px-4" onDone={() => setMenuOpen(false)} />
              <div className="flex flex-col gap-4 p-4 text-lg font-medium">
                <NavLinks />
                {user && <Link href="/account" className="w-fit hover:text-primary">My account</Link>}
              </div>
              {/* Dark mode switch, only on very small phones (the navbar has no room for it there) */}
              <div className="flex items-center gap-2 px-4 text-lg font-medium min-[380px]:hidden">
                <ThemeToggle /> Dark mode
              </div>
              {/* Log in / Log out button pinned to the bottom of the menu */}
              <div className="mt-auto border-t p-4">
                {user
                  ? <Button variant="outline" className="w-full" onClick={() => { logout(); setMenuOpen(false); }}>Log out</Button>
                  : <Button asChild className="w-full"><Link href="/login">Log in</Link></Button>}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </nav>
    </header>
  );
}
