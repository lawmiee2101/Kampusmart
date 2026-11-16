// app/admin/layout.tsx
// Sets the tab title, then lets AdminGuard check the login and show the dashboard tabs.
import type { Metadata } from "next";
import { AdminGuard } from "@/components/admin-guard";

export const metadata: Metadata = { title: "Admin dashboard" };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminGuard>{children}</AdminGuard>;
}
