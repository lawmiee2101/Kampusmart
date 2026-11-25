// Light/dark mode for the whole site (saved in the browser, follows the device setting by default).
"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

// Wraps the whole app in app/layout.tsx
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    // attribute="class" puts class="dark" on <html> in dark mode; defaultTheme="system" follows the phone/computer setting
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem>
      {children}
    </NextThemesProvider>
  );
}
