// Shopping actions (add to cart, wishlist hearts) need an account.
// requireLogin("save items") returns true when someone is logged in; otherwise it
// explains why and sends them to the login page, which brings them back here afterwards.
"use client";

import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useAuth } from "./auth-context";

// Builds "/login?next=/the/page" so login can send them back
export function loginUrl(back: string) {
  return `/login?next=${encodeURIComponent(back)}`;
}

// Hook used by the cart and heart buttons
export function useRequireLogin() {
  const { user } = useAuth();
  const router = useRouter();
  const path = usePathname();

  // back: where to return after logging in (defaults to the current page)
  return (what: string, back = path) => {
    if (user) return true;
    toast(`Log in to ${what}`, { description: "It only takes a second, and we'll bring you right back." });
    router.push(loginUrl(back));
    return false;
  };
}
