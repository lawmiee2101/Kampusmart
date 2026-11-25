// Forgot password — FRONTEND ONLY for the prototype: shows the steps, but no email is actually sent.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { AuthShell } from "@/components/auth-shell";

// The forgot-password page (/forgot-password)
export default function ForgotPasswordPage() {
  // email = what they typed, sent = show the "Check your email" screen instead of the form
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [wait, setWait] = useState(0); // seconds until "Resend" works again

  // Count the resend timer down by 1 every second
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // "Send" just switches to the "Check your email" screen and starts a 30s timer
  function send(e?: React.FormEvent) {
    e?.preventDefault();
    setSent(true);
    setWait(30);
  }

  // After sending: the confirmation screen
  if (sent) {
    return (
      <AuthShell title="Check your email">
        <div className="flex flex-col items-center gap-5 text-center animate-in fade-in zoom-in-95 duration-300">
          <span className="grid size-16 place-items-center rounded-full bg-lagoon/15 text-lagoon"><MailCheck className="size-8" /></span>
          <p className="text-muted-foreground">
            If an account uses <span className="font-medium text-foreground">{email}</span>, we sent a link to reset your password. It expires in 30 minutes.
          </p>
          {/* Resend button, disabled until the timer runs out */}
          <Button variant="outline" className="w-full" disabled={wait > 0} onClick={() => send()}>
            {wait > 0 ? `Resend in ${wait}s` : "Resend link"}
          </Button>
          <Button asChild variant="ghost"><Link href="/login"><ArrowLeft data-icon="inline-start" /> Back to sign in</Link></Button>
          <p className="text-xs text-muted-foreground">Prototype: no email is actually sent.</p>
        </div>
      </AuthShell>
    );
  }

  // Before sending: the email form
  return (
    <AuthShell title="Forgot your password?" description="Enter your email and we'll send you a link to reset it.">
      <form onSubmit={send}>
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="email">Email</FieldLabel>
            <Input id="email" type="email" required autoComplete="email" placeholder="name@example.com" className="h-11"
              value={email} onChange={(e) => setEmail(e.target.value)} />
          </Field>
          <Button type="submit" size="lg" className="h-11 text-base">Send reset link</Button>
          {/* Back to the login page */}
          <Button asChild variant="ghost"><Link href="/login"><ArrowLeft data-icon="inline-start" /> Back to sign in</Link></Button>
        </FieldGroup>
      </form>
    </AuthShell>
  );
}
