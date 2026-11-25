// Admin: post announcements (shown on the home page) and delete old ones.
"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { addAnnouncement, deleteAnnouncement, getAnnouncements } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { ConfirmButton } from "@/components/confirm-button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import type { Announcement } from "@/lib/types";

// The admin's announcements page (/admin/announcements)
export default function AdminAnnouncementsPage() {
  // The posted announcements, plus the new-announcement form's values
  const [list, setList] = useState<Announcement[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");

  // Reload the list
  function refresh() { getAnnouncements().then(setList); }
  // Load the list when the page opens
  useEffect(refresh, []);

  // Post a new announcement (both boxes required)
  async function post(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !body.trim()) return setError("Add a title and a message.");
    await addAnnouncement(title.trim(), body.trim());
    // Clear the form after posting
    setTitle(""); setBody(""); setError("");
    toast.success("Announcement posted on the home page.");
    refresh();
  }

  // Delete an announcement
  async function remove(a: Announcement) {
    await deleteAnnouncement(a.id);
    toast.success("Announcement deleted.");
    refresh();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[22rem_1fr] lg:items-start">
      {/* Left: the form for a new announcement */}
      <Card>
        <CardHeader><CardTitle className="font-display text-xl">New announcement</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={post}>
            <FieldGroup>
              {/* Title box (red with the message box when either is empty) */}
              <Field data-invalid={!!error || undefined}>
                <FieldLabel htmlFor="a-title">Title</FieldLabel>
                <Input id="a-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Finals week pickup hours" />
              </Field>
              <Field data-invalid={!!error || undefined}>
                <FieldLabel htmlFor="a-body">Message</FieldLabel>
                <Textarea id="a-body" rows={4} value={body} onChange={(e) => setBody(e.target.value)} />
                {error && <FieldError>{error}</FieldError>}
              </Field>
              <Button type="submit">Post announcement</Button>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
      {/* Right: every posted announcement, each with a delete button */}
      <div className="flex flex-col gap-3">
        <h1 className="font-display text-3xl font-bold">Announcements</h1>
        {list.length === 0 ? <p className="text-muted-foreground">No announcements.</p> : (
          <ul className="flex flex-col divide-y rounded-2xl border bg-card">
            {list.map((a) => (
              <li key={a.id} className="flex items-start justify-between gap-3 p-4">
                {/* Title, message and the date it was posted, e.g. "November 24, 2026" */}
                <div>
                  <p className="font-semibold">{a.title}</p>
                  <p className="text-sm text-muted-foreground">{a.body}</p>
                  <p className="pt-1 text-xs text-muted-foreground">{new Date(a.createdAt).toLocaleDateString("en-PH", { month: "long", day: "numeric", year: "numeric" })}</p>
                </div>
                {/* Delete button, asks first */}
                <ConfirmButton title="Delete this announcement?" description={`"${a.title}" will disappear from the home page.`} confirmLabel="Delete" onConfirm={() => remove(a)}>
                  <Button size="icon" variant="ghost" aria-label={`Delete ${a.title}`}><Trash2 /></Button>
                </ConfirmButton>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
