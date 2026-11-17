// Browser tab title = the product's name (from the starter data).
import type { Metadata } from "next";
import { LoginGuard } from "@/components/login-guard";
import { seedProducts } from "@/data/seed";

// Next.js calls this to set the tab title for /products/<id>
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const product = seedProducts.find((p) => p.id === id);
  return { title: product?.name ?? "Product", description: product?.description };
}

// Members only: LoginGuard sends logged-out visitors to the login page
export default function Layout({ children }: { children: React.ReactNode }) {
  return <LoginGuard>{children}</LoginGuard>;
}
