// The bottom of every page: logo, quick links, help and legal pages.
import Link from "next/link";
import Image from "next/image";
import { Mail, MapPin } from "lucide-react";

// Footer links stored as data, so adding a link = adding one line here
const columns = [
  {
    title: "Shop",
    links: [
      { label: "All products", href: "/products" },
      { label: "Food", href: "/products?category=Food" },
      { label: "Clothing", href: "/products?category=Clothing" },
      { label: "Crafts", href: "/products?category=Crafts" },
      { label: "Services", href: "/products?category=Services" },
    ],
  },
  {
    title: "KampusMart",
    links: [
      { label: "About us", href: "/about" },
      { label: "Contact", href: "/about#contact" },
      { label: "Sell on KampusMart", href: "/sell" },
      { label: "FAQ", href: "/faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Terms of use", href: "/terms" },
      { label: "Privacy policy", href: "/privacy" },
    ],
  },
];

// The footer itself, shown at the bottom of every page
export function Footer() {
  return (
    <footer className="mt-20 bg-brand text-brand-foreground">
      {/* Thin marigold-and-lagoon stripe on top */}
      <div aria-hidden className="h-1.5 bg-gradient-to-r from-accent via-lagoon to-accent" />
      {/* 4 columns on medium screens and up (the first one wider), stacked on phones */}
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 md:grid-cols-[1.5fr_1fr_1fr_1fr]">
        {/* Left column: logo, short description, location and email */}
        <div className="flex flex-col gap-4">
          <Link href="/" className="flex items-center gap-2 font-display text-2xl font-bold">
            <Image src="/images/kampusmart_logo_white.png" alt="" width={40} height={37} className="h-auto w-10" />
            KampusMart
          </Link>
          {/* text-balance makes the lines about the same length instead of one long line and a short one */}
          <p className="max-w-xs text-balance text-sm text-brand-foreground/75">
            The marketplace for student-owned businesses, from PUP to any campus. Made by Iskolars, for every student.
          </p>
          <div className="flex flex-col gap-1.5 text-sm text-brand-foreground/75">
            {/* Location and team email */}
            <span className="flex items-center gap-2"><MapPin className="size-4" /> PUP Sta. Mesa, Manila</span>
            <span className="flex items-center gap-2"><Mail className="size-4" /> kampusmartstamesa@gmail.com</span>
          </div>
        </div>

        {/* One column of links for each item in "columns" */}
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
            <h2 className="font-display font-semibold text-accent">{col.title}</h2>
            {/* Each link nudges right a little on hover */}
            {col.links.map((l) => (
              <Link key={l.href} href={l.href} className="w-fit text-sm text-brand-foreground/80 transition hover:translate-x-0.5 hover:text-brand-foreground">
                {l.label}
              </Link>
            ))}
          </nav>
        ))}
      </div>
      {/* Bottom strip: copyright, disclaimer and photo credits */}
      <div className="border-t border-brand-foreground/15">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-brand-foreground/60 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} KampusMart. A student project at PUP.</span>
          <span>Not an official PUP website.</span>
        </div>
        {/* Photo credits (required by the photos' licenses) */}
        <div className="mx-auto max-w-6xl px-4 pb-24 text-xs text-brand-foreground/60 sm:pb-5">
          Photos: ube pandesal by{" "}
          <a className="underline hover:text-brand-foreground" href="https://commons.wikimedia.org/wiki/File:Ube_Pandesal_(Filipino_purple_yam_Bread_roll).jpg" target="_blank" rel="noreferrer">Ptrcparian</a>,{" "}
          <a className="underline hover:text-brand-foreground" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>, cropped;
          chocolate chip cookies by{" "}
          <a className="underline hover:text-brand-foreground" href="https://unsplash.com/photos/brown-cookies-on-white-ceramic-plate-8DWN4Gui9Yk" target="_blank" rel="noreferrer">Lindsey Savage on Unsplash</a>;
          demo seller portraits from <a className="underline hover:text-brand-foreground" href="https://unsplash.com/license" target="_blank" rel="noreferrer">Unsplash</a> (the people shown are not real sellers).
        </div>
      </div>
    </footer>
  );
}
