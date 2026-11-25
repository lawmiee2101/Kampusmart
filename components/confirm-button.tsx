// A button that asks "Are you sure?" in a styled pop-up before doing something hard to undo.
// Usage: <ConfirmButton title="Remove product?" onConfirm={...}><Button>Remove</Button></ConfirmButton>
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// title/description = text in the pop-up, confirmLabel = text on the action button,
// destructive = red button (default) or normal, onConfirm = what to run, children = the button that opens it
export function ConfirmButton({ title, description, confirmLabel = "Confirm", destructive = true, onConfirm, children }: {
  title: string; description?: string; confirmLabel?: string; destructive?: boolean;
  onConfirm: () => void | Promise<void>; children: React.ReactElement;
}) {
  // open = is the pop-up showing, busy = is the action still running
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  // Runs the action, then closes the pop-up
  async function confirm() {
    setBusy(true);
    await onConfirm();
    setBusy(false);
    setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {/* The button passed in is what opens the pop-up */}
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {/* Cancel just closes; the red button runs the action */}
        <DialogFooter>
          <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
          <Button variant={destructive ? "destructive" : "default"} onClick={confirm} disabled={busy}>{confirmLabel}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
