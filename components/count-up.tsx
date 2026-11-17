// A number that counts up from 0 when it first appears (e.g. "12 shops").
"use client";

import { useEffect, useState } from "react";

export function CountUp({ to, duration = 1200 }: { to: number; duration?: number }) {
  // The number currently shown
  const [value, setValue] = useState(0);

  useEffect(() => {
    if (to === 0) return;
    // Respect the device's "reduce motion" setting (jump straight to the end)
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = 0;
    // Runs every frame and moves the number closer to the target
    const tick = (now: number) => {
      const t = reduce ? 1 : Math.min(1, (now - start) / duration);
      setValue(Math.round(to * (1 - Math.pow(1 - t, 3)))); // ease-out
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [to, duration]);

  return <span className="tabular-nums">{value}</span>;
}
