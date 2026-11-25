// A thin bar at the very top that starts the moment you click a link and finishes when the
// new page is on screen. The old page stays visible meanwhile (no blank or placeholder flash).
// It only appears if the page takes longer than a blink, so instant navigations show nothing.
"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

// idle = hidden, loading = growing across the top, done = jumps to full width and fades out
type Phase = "idle" | "loading" | "done";

export function NavProgress() {
  const path = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  // Timer for the short delay before the bar appears
  const timer = useRef<number>(undefined);

  // Start: any left-click on a link to another page of this site
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // Ignore clicks that won't change the page here: Ctrl/Cmd-click (new tab), right-click, or clicks another script cancelled
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      // Find the link that was clicked (the click may land on an icon inside the link)
      const a = (e.target as Element).closest?.("a");
      // Ignore links that open a new tab or download a file
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      // Ignore links to other websites, or to the page we're already on
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      // Wait 120ms before showing the bar, so instant page changes show nothing
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setPhase("loading"), 120);
    };
    // true = catch the click early (capture phase), before the link's own handler runs
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Finish: the address changed, so the new page has rendered
  useEffect(() => {
    // Cancel the bar if it hadn't appeared yet
    window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to the route change is the point
    setPhase((p) => (p === "loading" ? "done" : p));
    // After the finish animation (0.45s), hide it again
    const t = window.setTimeout(() => setPhase("idle"), 450);
    return () => window.clearTimeout(t);
  }, [path]);

  // The bar itself; its look and animation are in globals.css (.nav-progress)
  return <div aria-hidden className="nav-progress" data-phase={phase} />;
}
