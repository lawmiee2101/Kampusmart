// Contact form. There's no server yet, so "Send" opens the visitor's email app with the message filled in.
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";

export function ContactForm() {
  // What the visitor typed
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");

  // On submit: build an email and open the visitor's email app
  function send(e: React.FormEvent) {
    e.preventDefault();
    // encodeURIComponent makes spaces and symbols safe to put in a link
    const subject = encodeURIComponent(`KampusMart message from ${name}`);
    const body = encodeURIComponent(message);
    // mailto: opens the email app addressed to the team Gmail, with the subject and message filled in
    window.location.href = `mailto:kampusmartstamesa@gmail.com?subject=${subject}&body=${body}`;
  }

  return (
    <form onSubmit={send} className="rounded-2xl border bg-card p-5">
      <FieldGroup>
        <Field>
          {/* Name box */}
          <FieldLabel htmlFor="c-name">Your name</FieldLabel>
          <Input id="c-name" required value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field>
          {/* Message box */}
          <FieldLabel htmlFor="c-msg">Message</FieldLabel>
          <Textarea id="c-msg" required rows={4} value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        <Button type="submit" className="self-start">Send message</Button>
      </FieldGroup>
    </form>
  );
}
