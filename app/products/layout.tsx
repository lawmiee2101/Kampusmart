// Sets the browser tab title for this page.
import type { Metadata } from "next";

// The template carries " · KampusMart" down to product pages too
export const metadata: Metadata = { title: { default: "Shop", template: "%s · KampusMart" } };

// Just shows the page (this file only exists to set the title)
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
