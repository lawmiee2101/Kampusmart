// Tabs along the top of the seller and admin dashboards. Scrolls sideways on phones.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function DashboardNav({ title, links }: { title: string; links: { href: string; label: string }[] }) {
  const path = usePathname();
  // The longest matching link is the active one (so /seller doesn't stay active on /seller/orders)
  const active = links.filter((l) => path === l.href || path.startsWith(l.href + "/")).sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm font-medium text-muted-foreground">{title}</p>
      <nav aria-label={title} className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex w-max gap-1 border-b">
          {links.map((l) => (
            <Link key={l.href} href={l.href} aria-current={l.href === active ? "page" : undefined}
              className={cn("-mb-px border-b-2 px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                l.href === active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")}>
              {l.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
