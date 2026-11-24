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
      .catch(() => "/")
      .then((to) => {
        router.replace(to);
        router.refresh();
      });
  }, [router]);

  return <p className="p-6 text-sm">Signing you in with Google...</p>;
}