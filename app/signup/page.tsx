// Sign up: create a buyer account.
// Local demo mode: a simple form, saved in this browser.
// Supabase mode: sign in with Google first, then add your details. The profile is tied to that Google login,
// so nobody can create an account under someone else's email.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createUser, signInWithGoogle } from "@/lib/api";
import { isLocalMode, supabase } from "@/lib/supabase";
import { ConsentField, useTermsConsent } from "@/components/consent-field";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldError, FieldSeparator } from "@/components/ui/field";
import { AuthShell } from "@/components/auth-shell";
import { GoogleButton } from "@/components/google-button";
import { PasswordInput } from "@/components/password-input";

// The sign-up page (/signup)
export default function SignupPage() {
  const { user, ready, login, refreshUser } = useAuth();
  const router = useRouter();
  // Supabase mode: the Google account they signed in with (null = not signed in yet)
  const [google, setGoogle] = useState<{ id: string; email: string; name: string } | null>(null);
  // Online mode starts as "checking" until we know whether they're signed in with Google
  const [checking, setChecking] = useState(!isLocalMode);
  // Terms and Privacy consent (Data Privacy Act). Must be ticked before any sign-up button works.
  // Remembered for this visit only, so it survives the trip to Google and back (see useTermsConsent).
  const [agreed, setAgreed] = useTermsConsent();
  // Sent here from Login because their Google account has no KampusMart account yet (?new=1)
  const [firstTime, setFirstTime] = useState(false);
  // Read ?new=1 from the address once the page is open (window doesn't exist on the server)
  useEffect(() => setFirstTime(new URLSearchParams(window.location.search).has("new")), []);
  // The "first time here" note (only for people sent from Login) + the consent box, shown above the sign-up buttons
  const consent = <>
    {firstTime && (
      <p className="rounded-lg border bg-muted/50 p-3 text-center text-sm">
        This is your first time here. Agree to the terms and finish signing up to create your account.
      </p>
    )}
    <ConsentField checked={agreed} onChange={setAgreed} />
  </>;
  // buyer or seller, the form values, and an error message for each box
  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [form, setForm] = useState({ name: "", email: "", contactNumber: "", studentNumber: "", course: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Shortcut: set("name") makes the onChange for that box (and clears its error)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [k]: e.target.value });
    setErrors({ ...errors, [k]: "" });
  };

  // Supabase mode: find out if they already signed in with Google
  useEffect(() => {
    if (isLocalMode) return;
    // Ask Supabase who is signed in; fill in their name from their Google account
    supabase.auth.getUser().then(({ data }) => {
      const g = data.user;
      if (g?.email) {
        const name = String(g.user_metadata?.full_name ?? g.user_metadata?.name ?? "");
        setGoogle({ id: g.id, email: g.email.toLowerCase(), name });
        setForm((f) => ({ ...f, name: f.name || name }));
      }
      setChecking(false);
    });
  }, []);

  // Already have a KampusMart profile: nothing to sign up for
  useEffect(() => {
    if (!isLocalMode && ready && user) router.replace("/");
  }, [ready, user, router]);

  // Real Google sign-in (Supabase mode); Google sends them back here through /auth/callback
  async function googleSignUp() {
    try {
      await signInWithGoogle();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Google sign-in failed.");
    }
  }

  // Check the inputs, create the account, then log in
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    // Check each box; any problem is saved in `next` under that box's name
    if (!form.name.trim()) next.name = "Enter your full name.";
    // Mobile number: exactly 11 digits starting with 09
    if (!/^09\d{9}$/.test(form.contactNumber)) next.contactNumber = "Use an 11-digit mobile number starting with 09.";
    const sn = form.studentNumber.trim().toUpperCase();
    if (role === "seller" && !sn) next.studentNumber = "Sellers need a student number.";
    // Student number format, e.g. 2023-00001-MN-0
    else if (sn && !/^\d{4}-\d{5}-[A-Z]{2}-\d$/.test(sn)) next.studentNumber = "Use the format 2023-00001-MN-0.";
    if (role === "seller" && !form.course.trim()) next.course = "Enter your course and year, e.g. BSIT 3-1.";
    // Local demo only: Google handles the password in Supabase mode
    if (isLocalMode) {
      if (form.password.length < 8) next.password = "Use at least 8 characters.";
      if (form.confirm !== form.password) next.confirm = "Passwords don't match.";
    }
    if (!agreed) return; // the button is greyed out until they agree
    if (Object.keys(next).length) return setErrors(next);

    // Save the new account (returns null if the email is already used)
    const details = {
      name: form.name.trim(), contactNumber: form.contactNumber,
      studentNumber: form.studentNumber.trim().toUpperCase() || undefined, course: form.course.trim() || undefined,
    };
    let created;
    try {
    // Offline: use the typed email. Online: use the Google account's email and tie the account to that login
      created = isLocalMode
        ? await createUser({ ...details, email: form.email.trim().toLowerCase() })
        : await createUser({ ...details, email: google!.email }, google!.id);
    } catch (err) {
      return toast.error(err instanceof Error ? err.message : "Couldn't create your account.");
    }
    if (!created) return setErrors({ email: "An account already uses this email. Try signing in." });
    // Log the new account in
    if (isLocalMode) await login(created.email);
    else await refreshUser();
    toast.success(`Welcome to KampusMart, ${created.name.split(" ")[0]}!`);
    // Sellers continue to the student ID step
    router.push(role === "seller" ? "/sell" : "/");
  }

  // Builds one labeled box with its hint or error, so each field below is one line
  const field = (k: keyof typeof form, label: string, input: React.ReactNode, hint?: string) => (
    <Field data-invalid={!!errors[k] || undefined}>
      <FieldLabel htmlFor={k}>{label}</FieldLabel>
      {input}
      {hint && !errors[k] && <FieldDescription>{hint}</FieldDescription>}
      {errors[k] && <FieldError>{errors[k]}</FieldError>}
    </Field>
  );

  // Supabase mode, still checking for a Google sign-in
  if (checking) return <p className="py-20 text-center text-muted-foreground">Loading...</p>;

  // Supabase mode, not signed in with Google yet: that's the only way to make a real account
  if (!isLocalMode && !google) {
    return (
      <AuthShell title="Create your account" description="Sign up with your Google account, then add your details.">
        <FieldGroup>
          {consent}
          <GoogleButton label="Sign up with Google" onPick={() => {}} onClick={googleSignUp} disabled={!agreed} />
          <p className="text-center text-sm text-muted-foreground">
            Already have an account? <Link href="/login" className="font-medium text-primary underline underline-offset-4">Sign in</Link>
          </p>
        </FieldGroup>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Create your account" description={isLocalMode ? "Join the student marketplace in a minute." : "Almost done. Add your details to finish your account."}>
      <FieldGroup>
        {/* Agree first: every sign-up button below stays greyed out until this is ticked */}
        {consent}
        {/* Local demo: "Sign up with Google" opens the pretend account chooser */}
        {isLocalMode && <>
          <GoogleButton label="Sign up with Google" onPick={async (email) => { await login(email); router.push("/"); }} disabled={!agreed} />
          <FieldSeparator>or</FieldSeparator>
        </>}
        <form className="flex flex-col gap-5" onSubmit={submit}>
          {/* Buyer or seller */}
          <Field>
            <FieldLabel>I want to</FieldLabel>
            <div role="radiogroup" className="grid grid-cols-2 gap-2">
              {([["buyer", "Buy from students"], ["seller", "Sell my products"]] as const).map(([value, label]) => (
                // Two big buttons that act like radio buttons; the picked one turns maroon
                <button key={value} type="button" role="radio" aria-checked={role === value} onClick={() => setRole(value)}
                  className="rounded-lg border px-3 py-3 text-sm font-medium transition aria-checked:border-primary aria-checked:bg-primary aria-checked:text-primary-foreground hover:border-primary">
                  {label}
                </button>
              ))}
            </div>
            {role === "seller" && <FieldDescription>After signing up you&apos;ll upload your student ID for verification.</FieldDescription>}
          </Field>
          {/* Name, email and mobile number */}
          {field("name", "Full name", <Input id="name" required autoComplete="name" className="h-11" value={form.name} onChange={set("name")} placeholder="Juan Dela Cruz" />)}
          {isLocalMode
            ? field("email", "Email", <Input id="email" type="email" required autoComplete="email" className="h-11" value={form.email} onChange={set("email")} placeholder="name@example.com" />)
            : field("email", "Email", <Input id="email" type="email" className="h-11" value={google!.email} disabled />, "From your Google account.")}
          {field("contactNumber", "Mobile number", <Input id="contactNumber" required inputMode="numeric" autoComplete="tel" className="h-11" value={form.contactNumber} onChange={set("contactNumber")} placeholder="09XXXXXXXXX" />, "Sellers use this to arrange your pickup.")}
          {/* Student number and course (required only for sellers) */}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("studentNumber", role === "seller" ? "Student number" : "Student number (optional)", <Input id="studentNumber" className="h-11" value={form.studentNumber} onChange={set("studentNumber")} placeholder="2023-00001-MN-0" />)}
            {field("course", role === "seller" ? "Course and year" : "Course and year (optional)", <Input id="course" className="h-11" value={form.course} onChange={set("course")} placeholder="BSIT 3-1" />)}
          </div>
          {/* Password, typed twice */}
          {isLocalMode && <>
            {field("password", "Password", <PasswordInput id="password" required autoComplete="new-password" value={form.password} onChange={set("password")} />, "At least 8 characters.")}
            {field("confirm", "Confirm password", <PasswordInput id="confirm" required autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />)}
          </>}
          {/* Greyed out until the consent box is ticked */}
          <Button type="submit" size="lg" className="h-11 text-base" disabled={!agreed}>Create account</Button>
        </form>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account? <Link href="/login" className="font-medium text-primary underline underline-offset-4">Sign in</Link>
        </p>
      </FieldGroup>
    </AuthShell>
  );
}
