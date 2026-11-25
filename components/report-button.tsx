// "Report" link + pop-up form so buyers can flag a shop or product for the admin.
"use client";

import { useState } from "react";
import Link from "next/link";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { addReport } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// Reasons the buyer can pick from
const reasons = ["Wrong or misleading info", "Item not received", "Unsafe or prohibited item", "Rude or suspicious seller", "Something else"];

// type = reporting a shop or a product, id/name = which one
export function ReportButton({ type, id, name, className }: { type: "shop" | "product"; id: string; name: string; className?: string }) {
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
    await addReport({ reporterId: user!.id, target: { type, id }, reason: details.trim() ? `${reason}: ${details.trim()}` : reason });
    toast.success("Thanks. An admin will look into it.");
    setOpen(false); setDetails(""); setError("");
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
          <DialogDescription>Reports go to the KampusMart admins. The seller won&apos;t see who sent it.</DialogDescription>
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
