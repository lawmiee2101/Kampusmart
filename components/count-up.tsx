// A number that counts up from 0 when it first appears (e.g. "12 shops").
"use client";

import { useEffect, useState } from "react";

export function CountUp({ to, duration = 1200 }: { to: number; duration?: number }) {
  // The number currently shown
  const [value, setValue] = useState(0);

  useEffect(() => {
    // Nothing to count (0): stay at 0
    if (to === 0) return;
    // Respect the device's "reduce motion" setting (jump straight to the end)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // When the animation started, and the id of the next frame (so we can cancel it)
    const start = performance.now();
    let frame = 0;
    // Runs every frame and moves the number closer to the target
    const tick = (now: number) => {
      // t goes from 0 to 1 over `duration` ms (1 right away if reduce motion is on)
      const t = reduce ? 1 : Math.min(1, (now - start) / duration);
      setValue(Math.round(to * (1 - Math.pow(1 - t, 3)))); // ease-out
      // Not finished yet: run again on the next frame
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    // Stop the animation if the number leaves the page
    return () => cancelAnimationFrame(frame);
  }, [to, duration]);

  {/* tabular-nums makes every digit the same width, so the number doesn't wobble while counting */}
  return <span className="tabular-nums">{value}</span>;
}
