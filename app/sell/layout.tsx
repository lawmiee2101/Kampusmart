// Sets the browser tab title for this page.
import type { Metadata } from "next";

// Browser tab title for this section
export const metadata: Metadata = { title: "Sell on KampusMart" };

// Just shows the page (this file only exists to set the title)
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
