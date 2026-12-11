// Apply as a verified student seller: mobile number, student number, course and a photo of the student ID.
// An admin reviews it on Admin → Seller requests.
"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Clock, IdCard } from "lucide-react";
import { toast } from "sonner";
import { applyAsSeller, getUsers } from "@/lib/api";
import { SuspendedAlert } from "@/components/suspended-alert";
import { useAuth } from "@/lib/auth-context";
import { fileToDataUrl } from "@/lib/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { AuthShell } from "@/components/auth-shell";
import { ConsentField } from "@/components/consent-field";

// The seller application page (/sell)
export default function SellPage() {
  const { user, ready, login } = useAuth();
  // Until they type, each box shows what's already on the account (from Sign up or My account),
  // so they don't type it twice. The login loads after the page opens, so this can't be a starting value.
  const [typedStudentNumber, setStudentNumber] = useState<string>();
  const [typedCourse, setCourse] = useState<string>();
  const [typedContact, setContactNumber] = useState<string>();
  const studentNumber = typedStudentNumber ?? user?.studentNumber ?? "";
  const course = typedCourse ?? user?.course ?? "";
  const contactNumber = typedContact ?? user?.contactNumber ?? "";
  const [photo, setPhoto] = useState<string>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [agreed, setAgreed] = useState(false); // consent to collect the student ID (Data Privacy Act)

  // Still checking the login: show nothing yet
  if (!ready) return null;

  // The page shows something different for each kind of visitor (1 to 5 below):
  // 1. Not logged in: ask them to sign up or log in first
  if (!user) {
    return (
      <AuthShell title="Sell on KampusMart" description="Open your own shop and reach buyers at your school and beyond.">
        <div className="flex flex-col gap-3">
          <Button asChild size="lg"><Link href="/signup">Create an account</Link></Button>
          <Button asChild size="lg" variant="outline"><Link href="/login">I already have an account</Link></Button>
        </div>
      </AuthShell>
    );
  }

  // 2. Already a seller: link to the dashboard
  if (user.role === "seller") {
    return (
      <AuthShell title="You're already a seller">
        <div className="flex flex-col items-center gap-4 text-center">
          <BadgeCheck className="size-12 text-lagoon" />
          <Button asChild size="lg"><Link href="/seller">Open seller dashboard</Link></Button>
        </div>
      </AuthShell>
    );
  }

  // 3. Admins can't sell
  if (user.role === "admin") {
    return <AuthShell title="Admins can't open shops" description="Log in with a student account to apply." >{null}</AuthShell>;
  }

  // 4. Suspended accounts can't apply to sell
  if (user.suspended) {
    return (
      <AuthShell title="Can't apply right now">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="w-full text-left"><SuspendedAlert blocked="apply to sell" /></div>
          <Button asChild variant="outline"><Link href="/">Back to shopping</Link></Button>
        </div>
      </AuthShell>
    );
  }

  // 5. Already applied: waiting for the admin
  if (user.sellerStatus === "pending") {
    return (
      <AuthShell title="Application sent">
        <div className="flex flex-col items-center gap-4 text-center">
          <Clock className="size-12 text-accent" />
          <p className="text-muted-foreground">An admin is checking your student ID. Your seller dashboard opens as soon as you&apos;re approved.</p>
          <Button asChild variant="outline"><Link href="/">Back to shopping</Link></Button>
        </div>
      </AuthShell>
    );
  }

  // Check the form, then send the application to the admin
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    // Same student number format as Sign up, e.g. 2023-00001-MN-0
    if (!/^\d{4}-\d{5}-[A-Z]{2}-\d$/.test(studentNumber.trim().toUpperCase())) next.studentNumber = "Use the format 2023-00001-MN-0.";
    if (!course.trim()) next.course = "Enter your course and year, e.g. BSIT 3-1.";
    // Buyers need a way to reach the seller (it also becomes the new shop's contact number)
    if (!/^09\d{9}$/.test(contactNumber.trim())) next.contactNumber = "Use an 11-digit mobile number starting with 09.";
    if (!photo) next.photo = "Upload a clear photo of your student ID.";
    if (!agreed) next.consent = "Please agree before sending your student ID.";
    // One student number = one seller: stops a borrowed ID from opening a second shop
    if (!next.studentNumber) {
      const sn = studentNumber.trim().toUpperCase();
      const taken = (await getUsers()).some((u) => u.id !== user!.id && u.studentNumber?.toUpperCase() === sn);
      if (taken) next.studentNumber = "Another account already uses this student number. If it's yours, contact the KampusMart team.";
    }
    setErrors(next);
    if (Object.keys(next).length) return;
    // All good: send the application (the photo is saved with it) and show "Application sent"
    setSending(true);
    await applyAsSeller(user!.id, photo!, { studentNumber: studentNumber.trim().toUpperCase(), course: course.trim(), contactNumber: contactNumber.trim() });
    await login(user!.email); // refresh the saved login so this page shows "Application sent"
    toast.success("Application sent! An admin will review it soon.");
  }

  // Everyone else (buyers): the application form
  return (
    <AuthShell title="Apply as a student seller" description="We check every seller's student ID to keep KampusMart trustworthy.">
      <form onSubmit={submit} noValidate>
        <FieldGroup>
          {/* Shown if a previous application was rejected */}
          {user.sellerStatus === "rejected" && (
            <p className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">Your last application wasn&apos;t approved. Check that your ID photo is clear, then apply again.</p>
          )}
          {/* Mobile number: buyers use it to arrange meet-ups, and it becomes the shop's contact number */}
          <Field data-invalid={!!errors.contactNumber || undefined}>
            <FieldLabel htmlFor="mobile">Mobile number</FieldLabel>
            <Input id="mobile" className="h-11" inputMode="numeric" placeholder="09XXXXXXXXX" value={contactNumber} onChange={(e) => setContactNumber(e.target.value)} />
            {errors.contactNumber && <FieldError>{errors.contactNumber}</FieldError>}
          </Field>
          {/* Student number */}
          <Field data-invalid={!!errors.studentNumber || undefined}>
            <FieldLabel htmlFor="sn">Student number</FieldLabel>
            <Input id="sn" className="h-11" placeholder="2023-00001-MN-0" value={studentNumber} onChange={(e) => setStudentNumber(e.target.value)} />
            {errors.studentNumber && <FieldError>{errors.studentNumber}</FieldError>}
          </Field>
          {/* Course and year */}
          <Field data-invalid={!!errors.course || undefined}>
            <FieldLabel htmlFor="course">Course and year</FieldLabel>
            <Input id="course" className="h-11" placeholder="BSIT 3-1" value={course} onChange={(e) => setCourse(e.target.value)} />
            {errors.course && <FieldError>{errors.course}</FieldError>}
          </Field>
          {/* Student ID photo: the dashed box opens the file picker and shows a preview */}
          <Field data-invalid={!!errors.photo || undefined}>
            <FieldLabel htmlFor="sid">Student ID photo</FieldLabel>
            <label htmlFor="sid" className="flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed p-5 text-center text-sm text-muted-foreground transition hover:border-primary hover:text-primary has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
              {/* eslint-disable-next-line @next/next/no-img-element -- local preview of the chosen file */}
              {photo ? <img src={photo} alt="Your student ID" className="max-h-40 rounded-md" /> : <><IdCard className="size-8" /> Tap to upload the front of your ID</>}
            </label>
            {/* The real file input is hidden (sr-only); the dashed label above opens it.
               The chosen photo is shrunk to max 1000px so the ID text stays readable but the file stays small */}
            <input id="sid" type="file" accept="image/*" className="sr-only"
              onChange={async (e) => { const f = e.target.files?.[0]; if (f) { try { setPhoto(await fileToDataUrl(f, 1000)); } catch (err) { toast.error((err as Error).message); } } }} />
            <FieldDescription>Only admins see this photo.</FieldDescription>
            {errors.photo && <FieldError>{errors.photo}</FieldError>}
          </Field>
          {/* Consent box with an extra sentence about the ID photo; ticking it clears its error */}
          <ConsentField checked={agreed} onChange={(v) => { setAgreed(v); setErrors({ ...errors, consent: "" }); }} error={errors.consent}
            extra="I allow KampusMart admins to view my student ID photo to verify that I'm a student." />
          <Button type="submit" size="lg" className="h-11" disabled={sending}>{sending ? "Sending..." : "Send application"}</Button>
        </FieldGroup>
      </form>
    </AuthShell>
  );
}
