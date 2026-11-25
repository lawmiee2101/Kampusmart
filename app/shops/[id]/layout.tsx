// Browser tab title = the seller's or shop's name (from the starter data).
import type { Metadata } from "next";
import { LoginGuard } from "@/components/login-guard";
import { seedShops } from "@/data/seed";

// Next.js calls this to set the tab title for /shops/<id>
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const shop = seedShops.find((s) => s.id === id);
  return { title: shop?.name ?? "Seller", description: shop?.description };
}

// Members only: LoginGuard sends logged-out visitors to the login page
export default function Layout({ children }: { children: React.ReactNode }) {
  return <LoginGuard>{children}</LoginGuard>;
}
