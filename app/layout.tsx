// The frame around EVERY page: fonts, navbar, page content area, and pop-up messages.
import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { CartProvider } from "@/lib/cart-context";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
import { ScrollExtras } from "@/components/scroll-extras";
import { NavProgress } from "@/components/nav-progress";
import { ThemeProvider } from "@/components/theme-provider";
import { Splash } from "@/components/splash";
import { Toaster } from "@/components/ui/sonner";

// Fonts: Bricolage Grotesque for headings, Plus Jakarta Sans for body text.
// variable: "--font-..." makes each font a CSS variable that globals.css uses.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

// Text shown on the browser tab and in search results.
export const metadata: Metadata = {
  // Each page sets its own title; the template adds " · KampusMart" to it
  title: { default: "KampusMart", template: "%s · KampusMart" },
  description: "Shop from student-owned businesses and meet up wherever works for you",
};

// Every page on the site is placed inside this
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // suppressHydrationWarning: the theme and splash scripts add attributes to <html> before React loads
    <html lang="en" suppressHydrationWarning>
      {/* suppressHydrationWarning on <body> too: browser extensions like Grammarly add attributes to it before React loads */}
      <body suppressHydrationWarning className={`${display.variable} ${body.variable} flex min-h-dvh flex-col font-sans antialiased`}>
        {/* Keyboard users can jump straight past the navbar */}
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-background focus:px-4 focus:py-2 focus:shadow-lg focus:ring-3 focus:ring-ring/50">Skip to content</a>
        {/* Skip the loading screen if it was already shown this session, or if the visitor prefers less motion.
            beforeInteractive runs this before the page is drawn, so the splash never flashes. */}
        <Script id="splash-check" strategy="beforeInteractive">
          {/* If either is true, mark <html> with data-nosplash; the Splash component then removes itself */}
          {`try{if(sessionStorage.getItem("km:splash-seen")||matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.setAttribute("data-nosplash","")}catch(e){}`}
        </Script>
        {/* Loading screen on the first visit */}
        <Splash />
        {/* Light/dark mode for the whole site */}
        <ThemeProvider>
        {/* Share who is logged in, and their cart, with every page inside */}
        <AuthProvider>
          <CartProvider>
            {/* Top navigation bar, same on every page */}
            <Navbar />

            {/* The current page's content goes here, centered with side padding */}
            <main id="main" tabIndex={-1} className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 outline-none">{children}</main>

            {/* Links, help and legal pages, same on every page */}
            <Footer />

            {/* Where pop-up messages like "Added to cart" appear */}
            <Toaster />
            {/* Back-to-top button + navbar shadow when scrolling */}
            <ScrollExtras />
            {/* Thin loading bar when changing pages */}
            <NavProgress />
            {/* Gold bar at the very top that fills as you scroll down the page */}
            <div aria-hidden className="scroll-progress" />
          </CartProvider>
        </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}