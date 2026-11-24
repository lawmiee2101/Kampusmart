// "I agree to the Terms and Privacy Policy" checkbox, required before we collect personal data
// (Data Privacy Act of 2012). Used on Sign up and Apply to sell.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldContent, FieldError, FieldLabel } from "@/components/ui/field";

export function ConsentField({ checked, onChange, error, extra }: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  error?: string;
  extra?: string; // extra sentence, e.g. about the student ID photo
}) {
  return (
    <Field orientation="horizontal" data-invalid={!!error || undefined}>
      <Checkbox id="consent" checked={checked} onCheckedChange={(v) => onChange(v === true)} aria-invalid={!!error || undefined} />
      <FieldContent>
        <FieldLabel htmlFor="consent" className="font-normal leading-snug">
          <span>
            I agree to the{" "}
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

// Remembers on this browser whether the person ticked "I agree", so Login and Sign up share it
// and returning users don't have to tick it every time. Unticking it is remembered too.
const KEY = "km:terms-agreed";
export function useTermsConsent() {
  const [agreed, setAgreedState] = useState(false);
  useEffect(() => {
    try { if (localStorage.getItem(KEY) === "1") setAgreedState(true); } catch {}
  }, []);
  function setAgreed(v: boolean) {
    setAgreedState(v);
    try { localStorage.setItem(KEY, v ? "1" : "0"); } catch {}
  }
  return [agreed, setAgreed] as const;
}
