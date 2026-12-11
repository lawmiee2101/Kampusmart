// Banner shown to suspended accounts on the pages where they're blocked (selling, checkout, applying).
"use client";

import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

// Shows nothing unless the logged-in account is suspended.
// "blocked" says what they can't do on this page, e.g. "add or edit products".
// "note" adds a sentence, e.g. that a seller can still finish orders they already have.
export function SuspendedAlert({ blocked, note }: { blocked: string; note?: string }) {
  const { user } = useAuth();
  if (!user?.suspended) return null;
  {/* Red alert box with a shield icon */}
  return (
    <Alert variant="destructive">
      <ShieldAlert />
      <AlertTitle>Your account is suspended</AlertTitle>
      <AlertDescription>
        <p>An admin suspended your account, so you can&apos;t {blocked} right now. You can still browse.{note ? ` ${note}` : ""} If you think this is a mistake, send a report or contact the KampusMart team.</p>
      </AlertDescription>
    </Alert>
  );
}
