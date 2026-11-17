// Guard for every page under /admin: only logged-in admins may see them.
// Anyone else is sent to the login page.
"use client";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { DashboardNav } from "@/components/dashboard-nav";

// Wraps every admin page (see app/admin/layout.tsx)
export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();

  // Once we know who is logged in, redirect non-admins to /login.
  // replace (not push) so the Back button doesn't return to this blocked page.
  useEffect(() => {
    if (ready && user?.role !== "admin") router.replace("/login");
  }, [ready, user, router]);

  // Show nothing while checking, so the dashboard never flashes for the wrong user.
  if (!ready || user?.role !== "admin") return null;

  // An admin is logged in: show the requested admin page.
  return (
    <div className="flex flex-col gap-6">
      {/* Admin tabs, then the page itself */}
      <DashboardNav title="Admin dashboard" links={[{ href: "/admin", label: "Overview" }, { href: "/admin/sellers", label: "Seller requests" }, { href: "/admin/listings", label: "Listings" }, { href: "/admin/orders", label: "Orders" }, { href: "/admin/users", label: "Users & shops" }, { href: "/admin/reports", label: "Reports" }, { href: "/admin/announcements", label: "Announcements" }]} />
      {children}
    </div>
  );
}