// The row of shop names on the home page.
// It drifts sideways on its own, and people can drag it (mouse) or swipe it (touch) back and forth.
// Hovering or touching pauses it; it loops forever because the list is shown twice.
"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { Shop } from "@/lib/types";

const SPEED = 0.4; // pixels per frame while drifting

export function ShopTicker({ shops }: { shops: Shop[] }) {
  // ref = the scrolling row, paused = hovered/touched, drag = mouse-drag info
  const ref = useRef<HTMLDivElement>(null);
  const paused = useRef(false);
  const drag = useRef({ active: false, startX: 0, startScroll: 0, moved: false });

  // The auto-drift loop
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Respect the device's "reduce motion" setting: no drifting, but swiping still works
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let pos = el.scrollLeft; // keep fractional position (scrollLeft rounds on some screens)

    // Runs about 60 times a second: move a little, then schedule the next frame
    const tick = () => {
      const half = el.scrollWidth / 2; // width of one copy of the list
      if (!paused.current && !drag.current.active && !reduce) pos += SPEED;
      else pos = el.scrollLeft; // follow manual dragging/swiping
      // Wrap around seamlessly in both directions
      // (while dragging, shift the drag's starting point too so it doesn't jump)
      if (pos >= half) { pos -= half; drag.current.startScroll -= half; }
      if (pos < 1) { pos += half; drag.current.startScroll += half; }
      el.scrollLeft = pos;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // Stop the loop when the ticker leaves the page
    return () => cancelAnimationFrame(frame);
  }, [shops.length]);

  // Mouse dragging (touch screens already swipe natively)
  function onPointerDown(e: React.PointerEvent) {
    if (e.pointerType !== "mouse") return;
    drag.current = { active: true, startX: e.clientX, startScroll: ref.current!.scrollLeft, moved: false };
  }
  // Move the row by how far the mouse moved since the press (4px+ counts as a drag, not a click)
  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d.active) return;
    const dx = e.clientX - d.startX;
    if (Math.abs(dx) > 4) d.moved = true;
    ref.current!.scrollLeft = d.startScroll - dx;
  }
  // Letting go of the mouse ends the drag
  function endDrag() { drag.current.active = false; }

  return (
    // The edges fade out using a CSS mask
    <section aria-label="Shops on KampusMart" className="-my-6 [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
      <div
        // Hover/touch pauses it, a mouse can drag it
        ref={ref}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerLeave={() => { endDrag(); paused.current = false; }}
        onPointerEnter={() => (paused.current = true)}
        onTouchStart={() => (paused.current = true)}
        onTouchEnd={() => setTimeout(() => (paused.current = false), 1500)}
        // A drag shouldn't count as a click on the shop under the mouse
        onClickCapture={(e) => { if (drag.current.moved) { e.preventDefault(); e.stopPropagation(); drag.current.moved = false; } }}
        onDragStart={(e) => e.preventDefault()}
        className="flex cursor-grab gap-3 overflow-x-auto py-2 select-none [scrollbar-width:none] active:cursor-grabbing [&::-webkit-scrollbar]:hidden"
      >
        {/* The list twice so it can loop; the 2nd copy is hidden from screen readers and Tab */}
        {[...shops, ...shops].map((s, i) => (
          <Link
            key={s.id + i}
            href={`/shops/${s.id}`}
            // The second copy can't be reached with Tab, so keyboard users only go through each shop once
            tabIndex={i >= shops.length ? -1 : undefined}
            aria-hidden={i >= shops.length || undefined}
            className="flex shrink-0 items-center gap-2 rounded-full border bg-card px-4 py-2 text-sm font-medium whitespace-nowrap transition hover:border-primary hover:text-primary"
          >
            {/* Small dot before each name, cycling maroon, marigold, lagoon */}
            <span className={cn("size-2 rounded-full", ["bg-primary", "bg-accent", "bg-lagoon"][i % 3])} />
            {s.name}
          </Link>
        ))}
      </div>
    </section>
  );
}
