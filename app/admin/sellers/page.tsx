// Seller verification: the admin checks each applicant's student ID and approves or rejects them.
// To make a fake or borrowed ID harder to get through, each card shows:
// - the details the applicant typed, right next to their ID photo, to compare
// - a "PUP email" tag when they signed in with a PUP Google account (pup.edu.ph)
// - a red warning if another account already uses the same student number
// - a checklist the admin must tick before Approve works
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { getSellerApplications, getUsers, setSellerStatus } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { User } from "@/lib/types";

// What the admin confirms for every applicant before approving
const checks = [
  "The name on the ID matches the applicant's name",
  "The student number on the ID matches what they typed",
  "The photo is clear and the ID doesn't look edited",
  "The ID is still valid (current school year or validation sticker)",
];

// A PUP Google account (e.g. name@iskolarngbayan.pup.edu.ph) is extra proof they're a PUP student
const isPupEmail = (email: string) => /@([a-z0-9-]+\.)*pup\.edu\.ph$/i.test(email.trim());

// The admin's seller requests page (/admin/sellers)
export default function AdminSellersPage() {
  // Users waiting for a decision, and every account (to spot reused student numbers)
  const [pending, setPending] = useState<User[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  // Which checklist boxes are ticked, per applicant: { [userId]: [true, false, ...] }
  const [ticked, setTicked] = useState<Record<string, boolean[]>>({});

  // Load everyone whose seller application is waiting for a decision.
  function refresh() {
    getSellerApplications().then(setPending);
    getUsers().then(setUsers);
  }
  // Load the list when the page opens
  useEffect(refresh, []);

  // Other accounts with the same student number as this applicant (a sign of a borrowed ID)
  const sameNumber = (u: User) =>
    users.filter((x) => x.id !== u.id && !!u.studentNumber && x.studentNumber?.toUpperCase() === u.studentNumber.toUpperCase());

  // Tick or untick one checklist box for one applicant
  function toggle(userId: string, i: number, value: boolean) {
    setTicked((t) => {
      const list = [...(t[userId] ?? checks.map(() => false))];
      list[i] = value;
      return { ...t, [userId]: list };
    });
  }
  const allTicked = (userId: string) => checks.every((_, i) => ticked[userId]?.at(i));

  // Approve or reject one applicant, confirm it, and reload the list.
  async function decide(user: User, status: "approved" | "rejected") {
    await setSellerStatus(user.id, status);
    toast.success(`${user.name} ${status}.`);
    refresh();
  }

  // Nothing waiting: show a message instead of a blank page.
  if (pending.length === 0) {
    return (
      <div className="flex flex-col gap-5">
        <h1 className="font-display text-3xl font-bold">Seller requests</h1>
        <Empty className="border border-dashed"><EmptyHeader><EmptyTitle>No seller applications waiting</EmptyTitle></EmptyHeader></Empty>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
    <h1 className="font-display text-3xl font-bold">Seller requests</h1>
    <p className="text-sm text-muted-foreground">Compare each ID photo with the details beside it, tick every check, then approve. Reject anything unclear; they can apply again with a better photo.</p>
    {/* One card per applicant (2 per row on bigger screens) */}
    <div className="grid gap-4 md:grid-cols-2">
      {pending.map((u) => {
        const dupes = sameNumber(u);
        return (
        <Card key={u.id}>
          {/* Who is applying */}
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {u.name}
              {isPupEmail(u.email) ? <Badge className="bg-lagoon text-lagoon-foreground">PUP email</Badge> : <Badge variant="outline">Personal email</Badge>}
            </CardTitle>
            <CardDescription>{u.email}</CardDescription>
          </CardHeader>

          <CardContent className="flex flex-col gap-4">
            {/* What they typed, to compare with the ID */}
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-muted-foreground">Student number</dt><dd className="font-medium tabular-nums">{u.studentNumber ?? "None"}</dd>
              <dt className="text-muted-foreground">Course and year</dt><dd className="font-medium">{u.course ?? "None"}</dd>
              <dt className="text-muted-foreground">Mobile number</dt><dd className="font-medium tabular-nums">{u.contactNumber || "None"}</dd>
            </dl>

            {/* Same student number on another account: maybe a borrowed or shared ID */}
            {dupes.length > 0 && (
              <p className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                <span>This student number is also used by {dupes.map((d) => d.name).join(", ")}. Check carefully: the ID may be borrowed.</span>
              </p>
            )}

            {/* Their uploaded student ID, for the admin to check */}
            {u.studentIdPhoto
              // eslint-disable-next-line @next/next/no-img-element -- uploaded ID stored as a data URL
              ? <img src={u.studentIdPhoto} alt={`Student ID of ${u.name}`} className="max-h-64 rounded-md" />
              : <p className="text-sm text-muted-foreground">No ID photo uploaded.</p>}

            {/* Checklist: Approve stays off until every box is ticked */}
            <div className="flex flex-col gap-2">
              {checks.map((c, i) => (
                <div key={c} className="flex items-start gap-2">
                  <Checkbox id={`${u.id}-check-${i}`} checked={!!ticked[u.id]?.at(i)} onCheckedChange={(v) => toggle(u.id, i, v === true)} />
                  <Label htmlFor={`${u.id}-check-${i}`} className="text-sm font-normal leading-snug">{c}</Label>
                </div>
              ))}
            </div>
          </CardContent>

          {/* The admin's decision */}
          <CardFooter className="flex gap-2">
            {/* Approve turns them into a seller and makes their starter shop; Reject lets them apply again */}
            <Button onClick={() => decide(u, "approved")} disabled={!allTicked(u.id)}>Approve seller</Button>
            <Button variant="outline" onClick={() => decide(u, "rejected")}>Reject</Button>
          </CardFooter>
        </Card>
        );
      })}
    </div>
    </div>
  );
}
