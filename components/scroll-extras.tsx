// Small scroll touches shared by every page:
// - a "Back to top" button that appears after you scroll down
// - adds data-scrolled to <html> so the navbar can shrink and get a shadow
"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { cn } from "@/lib/utils";

export function ScrollExtras() {
  const [show, setShow] = useState(false);

  // Watch the scroll position
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setShow(y > 600);
      document.documentElement.toggleAttribute("data-scrolled", y > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    // Back-to-top button: fades in after 600px of scrolling
    <button
      type="button"
      aria-label="Back to top"
      onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
      className={cn(
        "fixed bottom-6 right-6 z-40 grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition duration-300 hover:-translate-y-1 hover:bg-primary/90",
        show ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
      )}
    >
      <ArrowUp className="size-5" />
    </button>
  );
}
