// The frame around EVERY page: fonts, navbar, page content area, and pop-up messages.
import type { Metadata } from "next";
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/lib/auth-context";
import { CartProvider } from "@/lib/cart-context";
import { Navbar } from "@/components/navbar";
import { Toaster } from "@/components/ui/sonner";

// Fonts (see Step 2): headings and body text.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-bricolage" });
const body = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

// Text shown on the browser tab and in search results.
export const metadata: Metadata = {
  title: "KampusMart",
  description: "Shop from student-owned businesses on campus",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${display.variable} ${body.variable} font-sans antialiased`}>
        {/* Share login and cart with every page */}
        <AuthProvider>
          <CartProvider>
            {/* Top navigation bar, same on every page */}
            <Navbar />

            {/* The current page's content goes here, centered with side padding */}
            <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>

            {/* Where pop-up messages like "Added to cart" appear */}
            <Toaster />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}