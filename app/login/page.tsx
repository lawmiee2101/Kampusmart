// Login page. Prototype: Google sign-in is simulated, and any password works for existing accounts.
// Demo buttons let presenters jump straight into a student, seller or admin account.
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GraduationCap, Store, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import type { User } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel, FieldError, FieldSeparator } from "@/components/ui/field";
import { AuthShell } from "@/components/auth-shell";
import { GoogleButton } from "@/components/google-button";
import { PasswordInput } from "@/components/password-input";

// The seed accounts from data/seed.ts, one per role
const demoAccounts = [
  { label: "Student", email: "buyer@kampusmart.test", icon: GraduationCap },
  { label: "Seller", email: "seller@kampusmart.test", icon: Store },
  { label: "Admin", email: "admin@kampusmart.test", icon: ShieldCheck },
];

// Where each role lands after logging in
const homeFor = (u: User) => (u.role === "admin" ? "/admin" : u.role === "seller" ? "/seller" : "/");

// The login page (/login)
export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Used by the form, the Google button and the demo buttons
  async function logInAs(address: string) {
    setBusy(true);
    const user = await login(address.trim().toLowerCase());
    setBusy(false);
    if (!user) {
      setError("No account uses that email. Check the spelling or sign up.");
      return;
    }
    toast.success(`Welcome back, ${user.name.split(" ")[0]}!`);
    // Came from a page that needs an account (e.g. the cart)? Go back there.
    const next = new URLSearchParams(window.location.search).get("next");
    router.push(next && next.startsWith("/") && !next.startsWith("//") ? next : homeFor(user));
  }

  return (
    <AuthShell title="Sign in to your account" description="Shop, sell or manage the market.">
      <FieldGroup>
        {/* "Continue with Google" (simulated) */}
        <GoogleButton onPick={logInAs} />

        <FieldSeparator>or</FieldSeparator>

        {/* Email + password form */}
        <form className="flex flex-col gap-5" onSubmit={(e) => { e.preventDefault(); logInAs(email); }}>
          <Field data-invalid={!!error || undefined}>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input id="email" type="email" required autoComplete="email" placeholder="name@example.com" className="h-11"
              value={email} aria-invalid={!!error || undefined}
              onChange={(e) => { setEmail(e.target.value); setError(""); }} />
            {error && <FieldError>{error}</FieldError>}
          </Field>

          <Field>
            <div className="flex items-center justify-between">
              <FieldLabel htmlFor="password">Password</FieldLabel>
              {/* Link to reset the password */}
              <Link href="/forgot-password" className="text-sm text-primary underline-offset-4 hover:underline">Forgot your password?</Link>
            </div>
            <PasswordInput id="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>

          {/* Sign-in button (shows "Signing in..." while busy) */}
          <Button type="submit" size="lg" className="h-11 text-base" disabled={busy}>
            {busy ? "Signing in..." : "Sign in"}
          </Button>
        </form>

        {/* Link to the sign-up page */}
        <p className="text-center text-sm text-muted-foreground">
          Don&apos;t have an account? <Link href="/signup" className="font-medium text-primary underline underline-offset-4">Sign up</Link>
        </p>

        <FieldSeparator>or try a demo account</FieldSeparator>

        {/* One-click demo logins */}
        <div className="grid grid-cols-3 gap-2">
          {demoAccounts.map(({ label, email: demo, icon: Icon }) => (
            <Button key={label} type="button" variant="outline" className="hover-wiggle h-auto flex-col gap-1 py-3" onClick={() => logInAs(demo)}>
              <Icon />
              {label}
            </Button>
          ))}
        </div>
        <p className="text-center text-xs text-muted-foreground">Prototype: any password works for existing accounts.</p>
      </FieldGroup>
    </AuthShell>
  );
}
