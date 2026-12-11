// My account: edit your name, email, contact number, student number and course.
"use client";

import { needsToFinish } from "@/components/finish-account-gate";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { UserRoundCheck } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { updateUser } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { isLocalMode } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { User } from "@/lib/types";

// The "My account" page (/account): checks the login, then shows the form
export default function AccountPage() {
  const { user, ready } = useAuth();
  // Still checking the login: show nothing yet
  if (!ready) return null;
  // Not logged in: show a Log in button instead of the form
  if (!user) {
    return (
      <Empty>
        <EmptyHeader><EmptyTitle>Log in to see your account</EmptyTitle></EmptyHeader>
        <EmptyContent><Button asChild><Link href="/login">Log in</Link></Button></EmptyContent>
      </Empty>
    );
  }
  // key = user id, so the form starts over if someone else logs in
  return <AccountForm key={user.id} user={user} />;
}

// The form itself, filled in with the user's current details
function AccountForm({ user }: { user: User }) {
  // Starting values = the user's current details (empty boxes for optional ones)
  const { login } = useAuth();
  const [form, setForm] = useState({
    name: user.name, email: user.email, contactNumber: user.contactNumber,
    studentNumber: user.studentNumber ?? "", course: user.course ?? "",
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  // Shortcut: set("name") makes the onChange for that box (and clears its error)
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [k]: e.target.value }); setErrors({ ...errors, [k]: "" });
  };

  // Check the inputs, save them, then refresh the login so the new name shows everywhere
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Enter your name.";
    // Email: something@something.something
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Enter a valid email.";
    if (!/^09\d{9}$/.test(form.contactNumber)) next.contactNumber = "Use an 11-digit mobile number starting with 09.";
    const sn = form.studentNumber.trim().toUpperCase();
    // Student number is optional here, but if filled in it must match 2023-00001-MN-0
    if (sn && !/^\d{4}-\d{5}-[A-Z]{2}-\d$/.test(sn)) next.studentNumber = "Use the format 2023-00001-MN-0.";
    setErrors(next);
    if (Object.keys(next).length) return;
    // Save (returns null if another account already has that email)
    const updated = await updateUser(user.id, {
      name: form.name.trim(), email: form.email.trim().toLowerCase(), contactNumber: form.contactNumber,
      studentNumber: sn || undefined, course: form.course.trim() || undefined,
    });
    if (!updated) return setErrors({ email: "Another account already uses this email." });
    await login(updated.email); // refresh the saved login with the new details
    toast.success("Your details were saved.");
  }

  // Builds one labeled box with its error message, so each field below is one line
  const field = (k: keyof typeof form, label: string, props: React.ComponentProps<typeof Input> = {}) => (
    <Field data-invalid={!!errors[k] || undefined}>
      <FieldLabel htmlFor={`acc-${k}`}>{label}</FieldLabel>
      <Input id={`acc-${k}`} className="h-11" value={form[k]} onChange={set(k)} aria-invalid={!!errors[k] || undefined} {...props} />
      {errors[k] && <FieldError>{errors[k]}</FieldError>}
    </Field>
  );

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div>
        <h1 className="font-display text-4xl font-bold">My account</h1>
        {/* Not finished yet (no mobile number): explain why they were sent here */}
        {needsToFinish(user) && (
          <Alert className="my-4 border-accent bg-accent/15">
            <UserRoundCheck />
            <AlertTitle>Finish your account first</AlertTitle>
            <AlertDescription>
              <p>Add your mobile number below and save. Sellers use it to arrange your pickup or meet-up, and you can start shopping right after.</p>
            </AlertDescription>
          </Alert>
        )}
        {/* Role badge, plus a note if their seller application is in review */}
        <p className="flex flex-wrap items-center gap-2 text-muted-foreground">
          Signed in as <Badge variant="outline" className="capitalize">{user.role}</Badge>{/* capitalize: "buyer" shows as "Buyer" */}
          {user.sellerStatus === "pending" && <Badge className="bg-accent text-accent-foreground">Seller application in review</Badge>}
        </p>
      </div>
      <Card>
        <CardHeader><CardTitle className="font-display text-xl">Your details</CardTitle><CardDescription>Sellers see your name and number when you order, so they can arrange the meet-up.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={save} noValidate>
            <FieldGroup>
              {field("name", "Full name", { autoComplete: "name" })}
              {/* Supabase mode: the email is your Google account's, so it can't be changed here */}
              {isLocalMode
                ? field("email", "Email", { type: "email", autoComplete: "email" })
                : <Field>
                    <FieldLabel htmlFor="acc-email">Email</FieldLabel>
                    <Input id="acc-email" className="h-11" value={form.email} disabled />
                    <FieldDescription>From your Google account. It can&apos;t be changed here.</FieldDescription>
                  </Field>}
              {/* Mobile number, then student number and course side by side (stacked on phones) */}
              {field("contactNumber", "Mobile number", { inputMode: "numeric", autoComplete: "tel" })}
              <div className="grid gap-4 sm:grid-cols-2">
                {field("studentNumber", "Student number", { placeholder: "2023-00001-MN-0" })}
                {field("course", "Course and year", { placeholder: "BSIT 3-1" })}
              </div>
              <Button type="submit" className="self-start">Save changes</Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
      {/* Buyers who haven't applied yet get a shortcut to the seller application */}
      {user.role === "buyer" && user.sellerStatus !== "pending" && (
        <Card>
          <CardHeader><CardTitle className="font-display text-xl">Want to sell?</CardTitle><CardDescription>Open a shop after a quick student ID check.</CardDescription></CardHeader>
          <CardContent><Button asChild variant="outline"><Link href="/sell">Apply as a seller</Link></Button></CardContent>
        </Card>
      )}
    </div>
  );
}
