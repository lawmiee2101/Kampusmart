"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

export default function AuthCallbackPage() {
  const router = useRouter();

  useEffect(() => {
    supabase.auth.getSession().finally(() => {
      router.replace("/");
      router.refresh();
    });
  }, [router]);

  return <p className="p-6 text-sm">Signing you in with Google...</p>;
}