// A thin bar at the very top that starts the moment you click a link and finishes when the
// new page is on screen. The old page stays visible meanwhile (no blank or placeholder flash).
// It only appears if the page takes longer than a blink, so instant navigations show nothing.
"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

type Phase = "idle" | "loading" | "done";

export function NavProgress() {
  const path = usePathname();
  const [phase, setPhase] = useState<Phase>("idle");
  // Timer for the short delay before the bar appears
  const timer = useRef<number>(undefined);

  // Start: any left-click on a link to another page of this site
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element).closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || url.pathname === location.pathname) return;
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setPhase("loading"), 120);
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Finish: the address changed, so the new page has rendered
  useEffect(() => {
    window.clearTimeout(timer.current);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reacting to the route change is the point
    setPhase((p) => (p === "loading" ? "done" : p));
    const t = window.setTimeout(() => setPhase("idle"), 450);
    return () => window.clearTimeout(t);
  }, [path]);

  // The bar itself; its look and animation are in globals.css (.nav-progress)
  return <div aria-hidden className="nav-progress" data-phase={phase} />;
}
