// app/admin/layout.tsx
// Guard for every page under /admin: only logged-in admins may see them.
// Anyone else is sent to the login page.
"use client";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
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
  return <>{children}</>;
}