// First-visit loading screen (designed in Figma: "KampusMart – Loading screen").
// Shows once per browser session. It stays until the page is really ready:
// the fonts are loaded, the page and its images have finished loading, and the
// first photos on screen are decoded, so nothing pops in after it slides away.
// Then the marigold bar completes and the screen slides up.
// A tiny script in app/layout.tsx hides it before it's drawn on later visits
// and for people who turn on "reduce motion".
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

const MIN_MS = 900;   // long enough to see the animation
const MAX_MS = 4000;  // safety net: never block the site longer than this
const LEAVE_MS = 760; // bar finishes (220ms), then the slide (480ms), plus a little room

// Waits for the images you'll see first (visible and on the first screen) to be ready to draw.
// Each one gets at most 2.5s, so one slow photo can't hold the whole site back.
function imagesReady() {
  const imgs = [...document.images].filter((img) => {
    if (img.closest(".splash") || img.getClientRects().length === 0) return false; // skip hidden copies
    const r = img.getBoundingClientRect();
    return r.top < innerHeight && r.bottom > 0;
  });
  const capped = (img: HTMLImageElement) =>
    Promise.race([img.complete ? Promise.resolve() : img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
  return Promise.all(imgs.map(capped));
}

// The splash screen (added once in app/layout.tsx)
export function Splash() {
  // show -> leave (sliding up) -> gone (removed)
  const [phase, setPhase] = useState<"show" | "leave" | "gone">("show");
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Already seen this session (or reduced motion): remove right away
    if (document.documentElement.hasAttribute("data-nosplash")) { 
      timers.push(setTimeout(() => setPhase("gone"), 0));
      return () => timers.forEach(clearTimeout);
    }
    try { sessionStorage.setItem("km:splash-seen", "1"); } catch { /* storage blocked: still fine */ }

    let done = false;
    const start = performance.now();
    // Start hiding the splash (only once, and not before MIN_MS)
    const leave = () => {
      if (done) return;
      done = true;
      const wait = Math.max(0, MIN_MS - (performance.now() - start));
      timers.push(setTimeout(() => {
        // Finish the bar from wherever it is right now (no jump)
        const el = bar.current;
        if (el) el.style.setProperty("--bar-from", String(new DOMMatrix(getComputedStyle(el).transform).a));
        setPhase("leave");
      }, wait));
      timers.push(setTimeout(() => setPhase("gone"), wait + LEAVE_MS));
    };

    // Resolves when the whole page has finished loading
    const pageLoaded = new Promise<void>((resolve) => {
      if (document.readyState === "complete") resolve();
      else window.addEventListener("load", () => resolve(), { once: true });
    });
    // fonts + full page load, then give the page a moment to render its data and decode its photos
    Promise.all([document.fonts.ready, pageLoaded])
      .then(() => new Promise((r) => setTimeout(r, 150)))
      .then(imagesReady)
      .then(leave);
    timers.push(setTimeout(leave, MAX_MS));
    return () => timers.forEach(clearTimeout);
  }, []);

  // Fully hidden: render nothing
  if (phase === "gone") return null;

  return (
    <div className="splash" data-phase={phase} role="status" aria-label="Loading KampusMart">
      {/* Background glows */}
      <div aria-hidden className="splash-glow splash-glow-a" />
      <div aria-hidden className="splash-glow splash-glow-b" />
      {/* Logo, name and loading bar */}
      <div className="splash-lockup">
        <Image src="/images/kampusmart_logo_white.png" alt="" width={104} height={96} priority className="splash-logo h-auto w-20 sm:w-26" />
        <span className="splash-word font-display text-4xl font-extrabold tracking-tight sm:text-5xl">KampusMart</span>
        <span className="splash-track"><span ref={bar} className="splash-bar" /></span>
      </div>
      {/* Tagline */}
      <p className="splash-tag">Made and sold by students</p>
    </div>
  );
}
