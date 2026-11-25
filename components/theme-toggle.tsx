// Sun/moon button that switches between light and dark mode.
// The switch is one smooth animation: the new theme spreads out in a circle from the button.
// (The browser takes a picture of the page and animates that, instead of
// recoloring hundreds of elements one by one, which is what made it lag.)
"use client";

import { useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

// true only in the browser, so the icon doesn't flicker during the first render
const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

// The light/dark button in the navbar
export function ThemeToggle({ className }: { className?: string }) {
  // resolvedTheme = the theme actually showing ("light" or "dark"), setTheme = change and save it
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useMounted();
  const dark = mounted && resolvedTheme === "dark";

  // On click: switch the theme with a circle animation
  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next = dark ? "light" : "dark";
    const html = document.documentElement;
    // Apply the new theme right away (next-themes would do it a moment later)
    const apply = () => {
      html.classList.toggle("dark", next === "dark");
      html.style.colorScheme = next;
      flushSync(() => setTheme(next));
    };

    // No animation support or "reduce motion" on: just switch
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) { apply(); return; }

    // Circle grows from the middle of the button until it covers the whole screen
    // Find the middle of the button
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = left + width / 2, y = top + height / 2;
    // Measure the distance to the farthest corner of the screen: that's how big the circle must grow
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    html.classList.add("theme-vt"); // the whole page (navbar included) animates together
    // The browser takes a picture of the page, switches the theme, then animates between the old and new picture
    const t = document.startViewTransition(apply);
    t.ready.then(() => {
      // Grow a circle from the button to that size, revealing the new theme (0.55s)
      html.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 550, easing: "cubic-bezier(.2,.8,.2,1)", pseudoElement: "::view-transition-new(root)" }
      );
    }).catch(() => { /* animation skipped (e.g. tab hidden): the theme still changes */ });
    // When it's over, remove the helper class
    t.finished.catch(() => {}).finally(() => html.classList.remove("theme-vt"));
    // Safety net: if the browser can't draw the animation (e.g. window minimized), switch instantly
    setTimeout(() => { if (html.classList.contains("dark") !== (next === "dark")) t.skipTransition(); }, 400);
  }

  return (
    // Sun icon in dark mode, moon icon in light mode
    <Button variant="ghost" size="icon-lg" className={className} onClick={toggle}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}>
      {dark ? <Sun /> : <Moon />}
    </Button>
  );
}
