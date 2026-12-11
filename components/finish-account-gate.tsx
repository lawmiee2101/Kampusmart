// Makes people finish their account before using KampusMart.
// A signed-in account without a valid mobile number (e.g. a Google account that skipped the
// sign-up details) is sent to My account from any page until they add one. Sellers need the
// number to arrange meet-ups, and buyers need it to be reached.
"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth-context";

// Pages they can still open while finishing: the account page itself, sign-in steps and the legal pages
const allowed = ["/account", "/auth", "/signup", "/login", "/privacy", "/terms"];

// true if this account still needs a mobile number (admins don't need one)
export function needsToFinish(user: { role: string; contactNumber?: string } | null) {
  return !!user && user.role !== "admin" && !/^09\d{9}$/.test(user.contactNumber ?? "");
}

// Added once in app/layout.tsx; shows nothing, it only redirects
export function FinishAccountGate() {
  const { user, ready } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!ready || !needsToFinish(user)) return;
    if (allowed.some((p) => pathname === p || pathname.startsWith(p + "/"))) return;
    router.replace("/account?finish=1");
  }, [ready, user, pathname, router]);

  return null;
}
