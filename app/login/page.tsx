// Login page (/login): Google sign-in, email + password, and one-tap demo accounts.
// No "I agree" box here: people logging in already agreed when they signed up.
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

// The three one-tap demo buttons at the bottom (they also work offline, for the presentation)
const demoAccounts = [
  { label: "Student", email: "buyer@kampusmart.test", icon: GraduationCap },
  { label: "Seller", email: "seller@kampusmart.test", icon: Store },
  { label: "Admin", email: "admin@kampusmart.test", icon: ShieldCheck },
];

// Where each kind of account lands after logging in: admins -> admin dashboard, sellers -> seller dashboard, buyers -> home
const homeFor = (u: User) => (u.role === "admin" ? "/admin" : u.role === "seller" ? "/seller" : "/");

export default function LoginPage() {
  // email/password = what's typed, error = message under the email box, busy = disables the buttons while logging in
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Logs in with an email (used by the form, the demo buttons and the pretend Google chooser)
  async function logInAs(address: string) {
    setBusy(true);
    setError("");
    const user = await login(address.trim().toLowerCase());
    setBusy(false);
    if (!user) {
      setError("No account uses that email. Check the spelling or sign up.");
      return;
    }
    // Greet them by first name
    toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
    // ?next=/cart means they were sent here from the cart, so go back there after logging in
    const next = new URLSearchParams(window.location.search).get("next");
    // Only go back to a page on this site ("//x" or "/\\x" would leave it)
    const safe = next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\");
    router.push(safe ? next : homeFor(user));
  }

  // A Google account with no KampusMart account yet: send them to Sign up (Terms box + details)
  // instead of logging them in
  function firstTimeGoogle() {
    router.push("/signup?new=1");
  }

  // Online mode: real Google sign-in. /auth/callback logs in existing accounts
  // and sends first-timers to Sign up.
  async function handleGoogleClick() {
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
        {/* Online: real Google sign-in. Offline demo: the pretend account chooser
            (existing account = log in, "Use another account" = go to Sign up) */}
        <GoogleButton
          onPick={logInAs}
          onClick={isLocalMode ? undefined : handleGoogleClick}
          onAnother={firstTimeGoogle}
          disabled={busy}
        />

        {/* Offline demo only: the email form and demo buttons. On the live site Google is the only way in,
            so passwords stay with Google and KampusMart never sees or stores one. */}
        {isLocalMode && <>
        <FieldSeparator>or</FieldSeparator>

        {/* Email + password form. Enter or the Sign in button runs logInAs with the typed email */}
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

          {/* Password box with the "Forgot your password?" link beside its label */}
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

          {/* Shows "Signing in..." while it works */}
          <Button type="submit" size="lg" className="h-11 text-base" disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </Button>
        </form>
        </>}

        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-medium text-primary underline underline-offset-4">
            Sign up
          </Link>
        </p>

        {isLocalMode && <>
        <FieldSeparator>or try a demo account</FieldSeparator>

        {/* Demo account buttons: Student, Seller, Admin */}
        <div className="grid grid-cols-3 gap-2">
          {demoAccounts.map(({ label, email: demo, icon: Icon }) => (
            <Button
              key={label}
              type="button"
              variant="outline"
              className="hover-wiggle h-auto flex-col gap-1 py-3"
              disabled={busy}
              onClick={() => logInAs(demo)}
            >
              <Icon />
              {label}
            </Button>
          ))}
        </div>
        </>}
        {/* Small note that changes with the mode */}
        <p className="text-center text-xs text-muted-foreground">
          {isLocalMode
            ? "Offline demo mode: any password works for seed accounts."
            : "Sign in with your Google account. KampusMart never sees your password."}
        </p>
      </FieldGroup>
    </AuthShell>
  );
}