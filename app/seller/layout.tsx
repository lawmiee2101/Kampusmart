// app/seller/layout.tsx
// Sets the tab title, then lets SellerGuard check the login and show the dashboard tabs.
import type { Metadata } from "next";
import { SellerGuard } from "@/components/seller-guard";

// Browser tab title for this section
export const metadata: Metadata = { title: "Seller dashboard" };

// The guard checks the role and adds the dashboard tabs
export default function SellerLayout({ children }: { children: React.ReactNode }) {
  return <SellerGuard>{children}</SellerGuard>;
}
