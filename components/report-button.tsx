// "Report" link + pop-up form so buyers can flag a shop or product, and sellers can flag a buyer, for the admin.
"use client";

import { useState } from "react";
import Link from "next/link";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { addReport } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import type { ReportTargetType } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// Reasons a buyer can pick when reporting a shop or product
const shopReasons = ["Wrong or misleading info", "Item not received", "Unsafe or prohibited item", "Rude or suspicious seller", "Something else"];
// Reasons a seller can pick when reporting a buyer
const buyerReasons = ["Didn't show up at pickup or meet-up", "Fake or wrong proof of payment", "Didn't pay", "Rude or suspicious buyer", "Something else"];

// type = reporting a shop, a product or a buyer; id/name = which one
// context = extra info added to the report, e.g. "Order #1234" when a seller reports a buyer
export function ReportButton({ type, id, name, context, className }: { type: ReportTargetType; id: string; name: string; context?: string; className?: string }) {
  const reasons = type === "buyer" ? buyerReasons : shopReasons;
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  // The form's values and error message
  const [reason, setReason] = useState(reasons[0]);
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");

  // Check the form, send the report to the admins, then reset it
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // "Something else" needs details, otherwise the admin won't know what happened
    if (reason === "Something else" && !details.trim()) return setError("Tell us what happened.");
    // Save the report; the details are added after the reason, e.g. "Item not received: paid on Monday"
    // and the context (like the order number) goes in front, e.g. "Order #1234 · Didn't pay"
    const text = details.trim() ? `${reason}: ${details.trim()}` : reason;
    try {
      await addReport({ reporterId: user!.id, target: { type, id }, reason: context ? `${context} · ${text}` : text });
    } catch (err) {
      return setError(err instanceof Error ? err.message : "Couldn't send the report. Try again.");
    }
    toast.success("Thanks. An admin will look into it.");
    setOpen(false); setReason(reasons[0]); setDetails(""); setError("");
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* The small "Report shop / product" button */}
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className={className}><Flag data-icon="inline-start" /> Report {type}</Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Report {name}</DialogTitle>
          <DialogDescription>Reports go to the KampusMart admins. The {type === "buyer" ? "buyer" : "seller"} won&apos;t see who sent it.</DialogDescription>
        </DialogHeader>
        {/* Must be logged in to send a report */}
        {!user ? (
          <Button asChild><Link href="/login">Log in to send a report</Link></Button>
        ) : (
          <form onSubmit={submit}>
            <FieldGroup>
              <Field>
                {/* Pick a reason (radio buttons) */}
                <FieldLabel>What&apos;s wrong?</FieldLabel>
                <div className="flex flex-col gap-2" role="radiogroup">
                  {reasons.map((r) => (
                    // Each reason is a whole clickable card; has-checked highlights the one that's picked
                    <label key={r} className="flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition has-checked:border-primary has-checked:bg-primary/5">
                      <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="accent-primary" />
                      {r}
                    </label>
                  ))}
                </div>
              </Field>
              <Field data-invalid={!!error || undefined}>
                {/* Extra details (required for "Something else") */}
                <FieldLabel htmlFor="report-details">Details {reason !== "Something else" && "(optional)"}</FieldLabel>
                <Textarea id="report-details" value={details} onChange={(e) => { setDetails(e.target.value); setError(""); }} />
                {error && <FieldError>{error}</FieldError>}
              </Field>
              <Button type="submit">Send report</Button>
            </FieldGroup>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
