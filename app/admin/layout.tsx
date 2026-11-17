// app/admin/layout.tsx
// Sets the tab title, then lets AdminGuard check the login and show the dashboard tabs.
import type { Metadata } from "next";
import { AdminGuard } from "@/components/admin-guard";

// Browser tab title for this section
export const metadata: Metadata = { title: "Admin dashboard" };

// The guard checks the role and adds the dashboard tabs
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminGuard>{children}</AdminGuard>;
}
