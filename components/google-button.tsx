// "Continue with Google" — FRONTEND ONLY for the prototype.
// It opens a Google-style account chooser with the demo accounts instead of real Google sign-in.
// To make it real later, replace onPick with Firebase's signInWithPopup(GoogleAuthProvider).
"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// The demo accounts shown in the fake Google chooser
const accounts = [
  { name: "Juan Dela Cruz", email: "buyer@kampusmart.test", color: "bg-lagoon" },
  { name: "Mylene Santos", email: "seller@kampusmart.test", color: "bg-brand" },
  { name: "KampusMart Admin", email: "admin@kampusmart.test", color: "bg-accent text-accent-foreground" },
];

export function GoogleButton({ onPick, label = "Continue with Google" }: { onPick: (email: string) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<string>();

  // Called when an account is clicked
  function pick(email: string) {
    setLoading(email);
    // Short pause so it feels like a real sign-in
    setTimeout(() => { setOpen(false); setLoading(undefined); onPick(email); }, 700);
  }

  return (
    <>
      {/* The "Continue with Google" button */}
      <Button type="button" variant="outline" size="lg" className="h-11 w-full gap-2 text-base font-medium" onClick={() => setOpen(true)}>
        <span aria-hidden className="font-display text-xl font-bold leading-none">G</span>
        {label}
      </Button>

      {/* The account chooser pop-up */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="items-center text-center">
            <span aria-hidden className="font-display text-3xl font-bold">G</span>
            <DialogTitle>Choose an account</DialogTitle>
            <DialogDescription>to continue to KampusMart</DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col divide-y rounded-xl border">
            {/* One row per demo account */}
            {accounts.map((a) => (
              <li key={a.email}>
                <button type="button" disabled={!!loading} onClick={() => pick(a.email)}
                  className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-muted disabled:opacity-60">
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full font-semibold text-white ${a.color}`}>{a.name[0]}</span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium">{a.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{a.email}</span>
                  </span>
                  {loading === a.email && <span className="ml-auto size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />}
                </button>
              </li>
            ))}
            <li>
              {/* "Use another account" just closes the chooser (prototype only) */}
              <button type="button" onClick={() => setOpen(false)} className="flex w-full items-center gap-3 p-3 text-left text-sm transition hover:bg-muted">
                <span className="grid size-9 place-items-center rounded-full bg-muted"><UserPlus className="size-4" /></span>
                Use another account
              </button>
            </li>
          </ul>
          <p className="text-center text-xs text-muted-foreground">Prototype: Google sign-in is simulated with demo accounts.</p>
        </DialogContent>
      </Dialog>
    </>
  );
}
