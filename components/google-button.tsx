// "Continue with Google" — uses real Google OAuth when `onClick` is provided (Supabase mode),
// or opens the simulated Google account chooser in offline local demo mode.
"use client";

import { useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";

// The pretend Google accounts shown in offline demo mode (they match the demo accounts)
const accounts = [
  { name: "Juan Dela Cruz", email: "buyer@kampusmart.test", color: "bg-lagoon" },
  { name: "Mylene Santos", email: "seller@kampusmart.test", color: "bg-brand" },
  { name: "KampusMart Admin", email: "admin@kampusmart.test", color: "bg-accent text-accent-foreground" },
];

// onPick = an account was chosen in the pretend chooser, onClick = real Google sign-in (online mode),
// label = button text ("Sign up with Google" on the Sign up page)
type GoogleButtonProps = {
  onPick: (email: string) => void;
  onClick?: () => void | Promise<void>;
  // "Use another account" in the pretend chooser (a Google account with no KampusMart account yet)
  onAnother?: () => void;
  disabled?: boolean;
  label?: string;
};

export function GoogleButton({
  onPick,
  onClick,
  onAnother,
  disabled = false,
  label = "Continue with Google",
}: GoogleButtonProps) {
  // open = is the pretend chooser showing, loading = the email being "signed in" (shows a spinner)
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState<string>();

  // Picking an account: show a spinner for 0.7s so it feels like Google, then close and log in
  function pick(email: string) {
    setLoading(email);
    setTimeout(() => {
      setOpen(false);
      setLoading(undefined);
      onPick(email);
    }, 700);
  }

  // Online mode has onClick (real Google). Offline mode doesn't, so it opens the pretend chooser instead
  function handleButtonClick() {
    if (onClick) {
      onClick();
      return;
    }
    setOpen(true);
  }

  return (
    <>
      {/* The "Continue with Google" button */}
      <Button
        type="button"
        variant="outline"
        size="lg"
        disabled={disabled}
        className="h-11 w-full gap-2 text-base font-medium"
        onClick={handleButtonClick}
      >
        <span aria-hidden className="font-display text-xl font-bold leading-none">G</span>
        {label}
      </Button>

      {/* The pretend "Choose an account" pop-up (offline demo only) */}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader className="items-center text-center">
            <span aria-hidden className="font-display text-3xl font-bold">G</span>
            <DialogTitle>Choose an account</DialogTitle>
            <DialogDescription>to continue to KampusMart</DialogDescription>
          </DialogHeader>
          <ul className="flex flex-col divide-y rounded-xl border">
            {/* One row per demo account: colored circle with the first letter, name and email */}
            {accounts.map((a) => (
              <li key={a.email}>
                <button
                  type="button"
                  disabled={!!loading}
                  onClick={() => pick(a.email)}
                  className="flex w-full items-center gap-3 p-3 text-left transition hover:bg-muted disabled:opacity-60"
                >
                  <span className={`grid size-9 shrink-0 place-items-center rounded-full font-semibold text-white ${a.color}`}>
                    {a.name[0]}
                  </span>
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium">{a.name}</span>
                    <span className="truncate text-xs text-muted-foreground">{a.email}</span>
                  </span>
                  {/* Spinner on the account being signed in */}
                  {loading === a.email && (
                    <span className="ml-auto size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                  )}
                </button>
              </li>
            ))}
            {/* Last row: a Google account with no KampusMart account yet (Login sends them to Sign up) */}
            <li>
              <button
                type="button"
                onClick={() => { setOpen(false); onAnother?.(); }}
                className="flex w-full items-center gap-3 p-3 text-left text-sm transition hover:bg-muted"
              >
                <span className="grid size-9 place-items-center rounded-full bg-muted">
                  <UserPlus className="size-4" />
                </span>
                Use another account
              </button>
            </li>
          </ul>
          <p className="text-center text-xs text-muted-foreground">
            Prototype: Google sign-in is simulated with demo accounts.
          </p>
        </DialogContent>
      </Dialog>
    </>
  );
}