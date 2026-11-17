// Shown for any address that doesn't exist.
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-5 text-center">
      {/* Big 404 and a friendly message */}
      <p className="font-display text-8xl font-bold text-primary">404</p>
      <h1 className="font-display text-3xl font-bold">This page went to buy turon</h1>
      <p className="max-w-md text-muted-foreground">We couldn&apos;t find what you were looking for. It may have moved or never existed.</p>
      {/* Buttons to get back on track */}
      <div className="flex flex-wrap justify-center gap-3">
        <Button asChild size="lg"><Link href="/">Go home</Link></Button>
        <Button asChild size="lg" variant="outline"><Link href="/products">Browse products</Link></Button>
      </div>
    </div>
  );
}
