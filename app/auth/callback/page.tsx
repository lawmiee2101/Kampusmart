// Google sends people here after they pick an account (online/Supabase mode only).
// Existing accounts go to the home page; first-timers go to Sign up to agree to the terms and add their details.
// An account with no mobile number yet goes to My account to add it (sellers need it to arrange meet-ups).
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getCurrentProfile } from "@/lib/api";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    // Signed in with Google: go home, or finish signing up if they don't have a KampusMart profile yet
    supabase.auth.getSession()
      .then(async ({ data }) => {
        if (!data.session) return "/";
        const profile = await getCurrentProfile();
        if (!profile) return "/signup?new=1";
        if (profile.role !== "admin" && !/^09\d{9}$/.test(profile.contactNumber ?? "")) {
          toast("Add your mobile number to finish your account.");
          return "/account";
        }
        return "/";
      })
      // Something went wrong reading the session: just go home
      .catch(() => "/")
      // replace (not push) so Back doesn't return to this in-between page; refresh reloads the navbar etc.
      .then((to) => {
        router.replace(to);
        router.refresh();
      });
  }, [router]);

  // Shown for a moment while the check above runs
  return <p className="p-6 text-sm">Signing you in with Google...</p>;
}