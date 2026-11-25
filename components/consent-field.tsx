// "I agree to the Terms and Privacy Policy" checkbox, required before we collect personal data
// (Data Privacy Act of 2012). Used on Sign up and Apply to sell.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldError, FieldLabel } from "@/components/ui/field";

// The checkbox itself. The page keeps the ticked/unticked state and passes it in (checked + onChange)
export function ConsentField({ checked, onChange, error, extra }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  extra?: string; // extra sentence, e.g. about the student ID photo
}) {
  return (
    <Field orientation="horizontal" data-invalid={!!error || undefined}>
      {/* v === true because Radix can also send "indeterminate"; we only count a real tick */}
      <Checkbox id="consent" checked={checked} onCheckedChange={(v) => onChange(v === true)} aria-invalid={!!error || undefined} />
      <FieldContent>
        {/* Clicking the sentence also ticks the box (htmlFor matches the checkbox id) */}
        <FieldLabel htmlFor="consent" className="font-normal leading-snug">
          <span>
            I agree to the{" "}
            {/* target="_blank" opens the Terms/Privacy pages in a new tab so the form isn't lost */}
            <Link href="/terms" target="_blank" className="font-medium text-primary underline underline-offset-4">Terms of use</Link>{" "}
            and the{" "}
            <Link href="/privacy" target="_blank" className="font-medium text-primary underline underline-offset-4">Privacy policy</Link>
            , and I allow KampusMart to use my information as described there.{extra ? ` ${extra}` : ""}
          </span>
        </FieldLabel>
        {error && <FieldError>{error}</FieldError>}
      </FieldContent>
    </Field>
  );
}

// Remembers the "I agree" tick for this visit only (sessionStorage), so it survives the trip to Google
// and back during sign up, but a new sign up on this browser has to tick it again.
const KEY = "km:signup-consent";
// Hook used by the Sign up page: const [agreed, setAgreed] = useTermsConsent()
export function useTermsConsent() {
  const [agreed, setAgreedState] = useState(false);
  // When the page opens, restore a tick from earlier in this visit (try/catch: storage can be blocked)
  useEffect(() => {
    try { if (sessionStorage.getItem(KEY) === "1") setAgreedState(true); } catch {}
  }, []);
  // Tick or untick: update the box and remember it for this visit
  function setAgreed(v: boolean) {
    setAgreedState(v);
    try { sessionStorage.setItem(KEY, v ? "1" : "0"); } catch {}
  }
  return [agreed, setAgreed] as const;
}
