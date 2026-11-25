// Google sends people here after they pick an account (online/Supabase mode only).
// Existing accounts go to the home page; first-timers go to Sign up to agree to the terms and add their details.
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getCurrentProfile } from "@/lib/api";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    // Signed in with Google: go home, or finish signing up if they don't have a KampusMart profile yet
    supabase.auth.getSession()
      .then(async ({ data }) => (data.session && !(await getCurrentProfile()) ? "/signup?new=1" : "/"))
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