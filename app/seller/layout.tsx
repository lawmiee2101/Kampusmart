// app/seller/layout.tsx
// Guard for every page under /seller: only logged-in sellers may see them.
// Anyone else is sent to the login page.
"use client";

import { useAuth } from "@/lib/auth-context";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function SellerLayout({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();

  // Once we know who is logged in, redirect non-sellers to /login.
  // replace (not push) so the Back button doesn't return to this blocked page.
  useEffect(() => {
    if (ready && user?.role !== "seller") router.replace("/login");
  }, [ready, user, router]);

  // Show nothing while checking, so the dashboard never flashes for the wrong user.
  if (!ready || user?.role !== "seller") return null;

  // A seller is logged in: show the requested seller page.
  return <>{children}</>;
}

