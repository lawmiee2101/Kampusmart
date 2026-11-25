// Tabs along the top of the seller and admin dashboards. Scrolls sideways on phones.
// The underline slides from the old tab to the new one instead of jumping.
"use client";

import { useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

// title = label above the tabs, links = the tabs to show
export function DashboardNav({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  const path = usePathname();
  // The longest matching link is the active one (so /seller doesn't stay active on /seller/orders)
  const active = links.filter((l) => path === l.href || path.startsWith(l.href + "/")).sort((a, b) => b.href.length - a.href.length)[0]?.href;

  // Position of the sliding underline, measured from the active tab
  const row = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ left: number; width: number } | null>(null);
  useLayoutEffect(() => {
    // Find the active tab and remember where it is and how wide it is
    const measure = () => {
      const el = row.current?.querySelector<HTMLElement>('[aria-current="page"]');
      setBar(el ? { left: el.offsetLeft, width: el.offsetWidth } : null);
      // On phones the tabs scroll sideways: bring the active tab into view
      const nav = row.current?.parentElement;
      if (el && nav && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = el.offsetLeft - (nav.clientWidth - el.offsetWidth) / 2;
    };
    // Measure now, and again when the window is resized
    measure();
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure); // tab widths change once the font loads
    return () => window.removeEventListener("resize", measure);
  }, [active]);

  return (
    <div style={{ viewTransitionName: "dash-nav" }} className="flex flex-col gap-3">
      {/* Small label above the tabs, e.g. "Seller dashboard" */}
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      {/* Tab row: scrolls sideways on small screens, scrollbar hidden.
          The right edge fades out on phones so people can tell there are more tabs. */}
      <nav aria-label={title} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] max-sm:pr-12 max-sm:[mask-image:linear-gradient(to_right,#000_80%,transparent)] [&::-webkit-scrollbar]:hidden">
        <div ref={row} className="relative flex w-max gap-1 border-b">
          {/* One link per tab; aria-current="page" marks the active one (also used to measure it above) */}
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.href === active ? "page" : undefined}
              className={cn("px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors duration-300",
                l.href === active ? "text-primary" : "text-muted-foreground hover:text-foreground")}>
              {l.label}
            </Link>
          ))}
          {/* The sliding underline under the active tab */}
          {bar && (
            <span aria-hidden className="absolute -bottom-px left-0 h-0.5 rounded-full bg-primary transition-[transform,width] duration-300 ease-[cubic-bezier(.2,.7,.2,1)] motion-reduce:transition-none"
              style={{ width: bar.width, transform: `translateX(${bar.left}px)` }} />
          )}
        </div>
      </nav>
    </div>
  );
}
