// Guard for every page that involves buying (product and seller pages, cart, checkout, wishlist, orders, account): only logged-in users may see them.
// Anyone else goes to the login page, then comes back here after logging in.
"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { loginUrl } from "@/lib/require-login";

// Wrap a page with this to make it members-only
export function LoginGuard({ children }: { children: React.ReactNode }) {
  const { user, ready } = useAuth();
  const router = useRouter();
  const path = usePathname();

  // Nobody logged in: show a message and go to the login page
  useEffect(() => {
    if (ready && !user) {
      toast("Log in to continue", { id: "login-needed", description: "You need an account to view products and sellers, and to buy." });
      router.replace(loginUrl(path));
    }
  }, [ready, user, router, path]);

  // Show nothing while checking, so the page never flashes for logged-out visitors
  if (!ready || !user) return null;
  return children;
}
