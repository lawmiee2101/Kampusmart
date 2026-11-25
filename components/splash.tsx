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
  // Every image on the page, except the splash's own logo and hidden ones
  const imgs = [...document.images].filter((img) => {
    if (img.closest(".splash") || img.getClientRects().length === 0) return false; // skip hidden copies
    // ...that's at least partly on the first screen
    const r = img.getBoundingClientRect();
    return r.top < innerHeight && r.bottom > 0;
  });
  // Wait for the image to be decoded, or 2.5s, whichever comes first
  const capped = (img: HTMLImageElement) =>
    Promise.race([img.complete ? Promise.resolve() : img.decode().catch(() => {}), new Promise((r) => setTimeout(r, 2500))]);
  return Promise.all(imgs.map(capped));
}

// The splash screen (added once in app/layout.tsx)
export function Splash() {
  // show -> leave (sliding up) -> gone (removed)
  const [phase, setPhase] = useState<"show" | "leave" | "gone">("show");
  // The marigold loading bar (we read its current width when finishing it)
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    // Every timer we start, so they can all be cancelled if the splash closes early
    const timers: ReturnType<typeof setTimeout>[] = [];
    // Already seen this session (or reduced motion): remove right away
    if (document.documentElement.hasAttribute("data-nosplash")) { 
      timers.push(setTimeout(() => setPhase("gone"), 0));
      return () => timers.forEach(clearTimeout);
    }
    // Remember this session has seen the splash, so other pages skip it
    try { sessionStorage.setItem("km:splash-seen", "1"); } catch { /* storage blocked: still fine */ }

    // done stops leave() from running twice (once when ready, once from the 4s safety timer)
    let done = false;
    const start = performance.now();
    // Start hiding the splash (only once, and not before MIN_MS)
    const leave = () => {
      if (done) return;
      done = true;
      // How much longer to wait so the splash shows for at least MIN_MS
      const wait = Math.max(0, MIN_MS - (performance.now() - start));
      timers.push(setTimeout(() => {
        // Finish the bar from wherever it is right now (no jump)
        const el = bar.current;
        if (el) el.style.setProperty("--bar-from", String(new DOMMatrix(getComputedStyle(el).transform).a));
        setPhase("leave");
      }, wait));
      // Remove it once the slide-up animation is over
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
    // Safety net: leave after MAX_MS even if something is still loading
    timers.push(setTimeout(leave, MAX_MS));
    return () => timers.forEach(clearTimeout);
  }, []);

  // Fully hidden: render nothing
  if (phase === "gone") return null;

  return (
    // data-phase switches the CSS animations (in globals.css) from "show" to "leave"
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
