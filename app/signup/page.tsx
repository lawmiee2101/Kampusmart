// Sign up: create a buyer account (saved in this browser for the prototype).
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createUser } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldError, FieldSeparator } from "@/components/ui/field";
import { AuthShell } from "@/components/auth-shell";
import { GoogleButton } from "@/components/google-button";
import { PasswordInput } from "@/components/password-input";

// The sign-up page (/signup)
export default function SignupPage() {
  const { login } = useAuth();
  const router = useRouter();
  // buyer or seller, the form values, and an error message for each box
  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [form, setForm] = useState({ name: "", email: "", contactNumber: "", studentNumber: "", course: "", password: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Shortcut: set("name") makes the onChange for that box (and clears its error)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [k]: e.target.value });
    setErrors({ ...errors, [k]: "" });
  };

  // Check the inputs, create the account, then log in
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!/^09\d{9}$/.test(form.contactNumber)) next.contactNumber = "Use an 11-digit mobile number starting with 09.";
    const sn = form.studentNumber.trim().toUpperCase();
    if (role === "seller" && !sn) next.studentNumber = "Sellers need a student number.";
    else if (sn && !/^\d{4}-\d{5}-[A-Z]{2}-\d$/.test(sn)) next.studentNumber = "Use the format 2023-00001-MN-0.";
    if (role === "seller" && !form.course.trim()) next.course = "Enter your course and year, e.g. BSIT 3-1.";
    if (form.password.length < 8) next.password = "Use at least 8 characters.";
    if (form.confirm !== form.password) next.confirm = "Passwords don't match.";
    if (Object.keys(next).length) return setErrors(next);

    // Save the new account (returns null if the email is already used)
    const user = await createUser({
      name: form.name.trim(), email: form.email.trim().toLowerCase(), contactNumber: form.contactNumber,
      studentNumber: form.studentNumber.trim().toUpperCase() || undefined, course: form.course.trim() || undefined,
    });
    if (!user) return setErrors({ email: "An account already uses this email. Try signing in." });
    await login(user.email);
    toast.success(`Welcome to KampusMart, ${user.name.split(" ")[0]}!`);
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

  return (
    <AuthShell title="Create your account" description="Join the student marketplace in a minute.">
      <FieldGroup>
        {/* "Sign up with Google" (simulated) */}
        <GoogleButton label="Sign up with Google" onPick={async (email) => { await login(email); router.push("/"); }} />
        <FieldSeparator>or</FieldSeparator>
        <form className="flex flex-col gap-5" onSubmit={submit}>
          {/* Buyer or seller */}
          <Field>
            <FieldLabel>I want to</FieldLabel>
            <div role="radiogroup" className="grid grid-cols-2 gap-2">
              {([["buyer", "Buy from students"], ["seller", "Sell my products"]] as const).map(([value, label]) => (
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
          {field("email", "Email", <Input id="email" type="email" required autoComplete="email" className="h-11" value={form.email} onChange={set("email")} placeholder="name@example.com" />)}
          {field("contactNumber", "Mobile number", <Input id="contactNumber" required inputMode="numeric" autoComplete="tel" className="h-11" value={form.contactNumber} onChange={set("contactNumber")} placeholder="09XXXXXXXXX" />, "Sellers use this to arrange your pickup.")}
          {/* Student number and course (required only for sellers) */}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("studentNumber", role === "seller" ? "Student number" : "Student number (optional)", <Input id="studentNumber" className="h-11" value={form.studentNumber} onChange={set("studentNumber")} placeholder="2023-00001-MN-0" />)}
            {field("course", role === "seller" ? "Course and year" : "Course and year (optional)", <Input id="course" className="h-11" value={form.course} onChange={set("course")} placeholder="BSIT 3-1" />)}
          </div>
          {/* Password, typed twice */}
          {field("password", "Password", <PasswordInput id="password" required autoComplete="new-password" value={form.password} onChange={set("password")} />, "At least 8 characters.")}
          {field("confirm", "Confirm password", <PasswordInput id="confirm" required autoComplete="new-password" value={form.confirm} onChange={set("confirm")} />)}
          <Button type="submit" size="lg" className="h-11 text-base">Create account</Button>
        </form>
        <p className="text-center text-sm text-muted-foreground">
          Already have an account? <Link href="/login" className="font-medium text-primary underline underline-offset-4">Sign in</Link>
        </p>
      </FieldGroup>
    </AuthShell>
  );
}
