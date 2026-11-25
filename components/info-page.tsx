// Shared layout for text pages (About, FAQ, Terms, Privacy): colored header + readable column.
import type { ReactNode } from "react";

// title/intro go in the maroon header; children is the page's sections
export function InfoPage({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-10">
      {/* Maroon header with the page title and intro */}
      <header className="relative overflow-hidden rounded-3xl bg-brand px-6 py-10 text-brand-foreground md:px-12 md:py-14">
        {/* Two blurred circles of color for decoration */}
        <div aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full bg-accent/40 blur-3xl" />
        <div aria-hidden className="absolute -bottom-24 left-1/4 size-64 rounded-full bg-lagoon/50 blur-3xl" />
        <div className="relative flex max-w-2xl flex-col gap-3 animate-in fade-in slide-in-from-bottom-3 duration-500">
          <h1 className="font-display text-4xl font-bold md:text-5xl">{title}</h1>
          {intro && <p className="text-brand-foreground/80 md:text-lg">{intro}</p>}
        </div>
      </header>
      {/* Page content: these classes style every h2, p and li inside it */}
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-8 leading-relaxed [&_h2]:font-display [&_h2]:text-2xl [&_h2]:font-bold [&_li]:ml-5 [&_li]:list-disc [&_p]:text-muted-foreground [&_li]:text-muted-foreground [&_section]:flex [&_section]:flex-col [&_section]:gap-3 [&_section]:scroll-mt-24">
        {children}
      </div>
    </div>
  );
}
