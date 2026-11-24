"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, Store, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { signInWithGoogle } from "@/lib/api";
import { isLocalMode } from "@/lib/supabase";
import type { User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel, FieldError, FieldSeparator } from "@/components/ui/field";
import { AuthShell } from "@/components/auth-shell";
import { GoogleButton } from "@/components/google-button";
import { PasswordInput } from "@/components/password-input";
import { ConsentField, useTermsConsent } from "@/components/consent-field";

const demoAccounts = [
  { label: "Student", email: "buyer@kampusmart.test", icon: GraduationCap },
  { label: "Seller", email: "seller@kampusmart.test", icon: Store },
  { label: "Admin", email: "admin@kampusmart.test", icon: ShieldCheck },
];

const homeFor = (u: User) => (u.role === "admin" ? "/admin" : u.role === "seller" ? "/seller" : "/");

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  // "I agree" to the Terms and Privacy policy. Logging in with Google for the first time also creates
  // the account, so the box is needed here too, not only on Sign up (Data Privacy Act).
  const [agreed, setAgreed] = useTermsConsent();

  async function logInAs(address: string) {
    setBusy(true);
    setError("");
    const user = await login(address.trim().toLowerCase());
    setBusy(false);
    if (!user) {
      setError("No account uses that email. Check the spelling or sign up.");
      return;
    }
    toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
    const next = new URLSearchParams(window.location.search).get("next");
    // Only go back to a page on this site ("//x" or "/\\x" would leave it)
    const safe = next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\");
    router.push(safe ? next : homeFor(user));
  }

  async function handleGoogleClick() {
    if (isLocalMode) {
      await logInAs("buyer@kampusmart.test");
      return;
    }
    try {
      setBusy(true);
      setError("");
      await signInWithGoogle();
    } catch (err) {
      setBusy(false);
      const message = err instanceof Error ? err.message : "Google sign-in failed.";
      setError(message);
      toast.error(message);
    }
  }

  return (
    <AuthShell title="Sign in to your account" description="Shop, sell or manage the market.">
      <FieldGroup>
        {/* Real Google OAuth in Supabase mode; demo fallback in local mode */}
        {/* Agree first: every way in below stays greyed out until this is ticked */}
        <ConsentField checked={agreed} onChange={setAgreed} />
        <GoogleButton onPick={logInAs} onClick={handleGoogleClick} disabled={busy || !agreed} />

        <FieldSeparator>or</FieldSeparator>

        <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); logInAs(email); }}>
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="name@example.com"
              className="h-11"
              value={email}
              aria-invalid={!!error || undefined}
              onChange={(e) => {
                setEmail(e.target.value);
                setError("");
              }}
            />
            {error && <FieldError>{error}</FieldError>}
          </Field>

          <Field>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password">Password</FieldLabel>
              <Link href="/forgot-password" className="text-sm text-primary underline-offset-4 hover:underline">
                Forgot your password?
              </Link>
            </div>
            <PasswordInput
              id="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          <Button type="submit" size="lg" className="h-11 text-base" disabled={busy || !agreed}>
            {busy ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-primary underline underline-offset-4">
            Sign up
          </Link>
        </p>

        <FieldSeparator>or try a demo account</FieldSeparator>

        <div className="grid grid-cols-3 gap-2">
          {demoAccounts.map(({ label, email: demo, icon: Icon }) => (
            <Button
              key={label}
              type="button"
              variant="outline"
              className="hover-wiggle h-auto flex-col gap-1 py-3"
              disabled={busy || !agreed}
              onClick={() => logInAs(demo)}
            >
              <Icon />
              {label}
            </Button>
          ))}
        </div>
        <p className="text-center text-xs text-muted-foreground">
          {isLocalMode
            ? "Offline demo mode: any password works for seed accounts."
            : "Use Google sign-in for real accounts, or switch NEXT_PUBLIC_DATA_MODE=local for offline demos."}
        </p>
      </FieldGroup>
    </AuthShell>
  );
}