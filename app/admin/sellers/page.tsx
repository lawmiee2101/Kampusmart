// Seller verification: the admin checks each applicant's student ID and approves or rejects them.
"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { getSellerApplications, setSellerStatus } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Empty, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { User } from "@/lib/types";

// The admin's seller requests page (/admin/sellers)
export default function AdminSellersPage() {
  // Users waiting for a decision
  const [pending, setPending] = useState<User[]>([]);

  // Load everyone whose seller application is waiting for a decision.
  function refresh() {
    getSellerApplications().then(setPending);
  }
  // Load the list when the page opens
  useEffect(refresh, []);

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
    {/* One card per applicant (2 per row on bigger screens) */}
    <div className="grid gap-4 md:grid-cols-2">
      {pending.map((u) => (
        <Card key={u.id}>
          {/* Who is applying */}
          <CardHeader>
            <CardTitle>{u.name}</CardTitle>
            <CardDescription>{u.studentNumber} · {u.course} · {u.email}</CardDescription>
          </CardHeader>

          {/* Their uploaded student ID, for the admin to check */}
          <CardContent>
            {u.studentIdPhoto
              // eslint-disable-next-line @next/next/no-img-element -- uploaded ID stored as a data URL
              ? <img src={u.studentIdPhoto} alt={`Student ID of ${u.name}`} className="max-h-64 rounded-md" />
              : <p className="text-sm text-muted-foreground">No ID photo uploaded.</p>}
          </CardContent>

          {/* The admin's decision */}
          <CardFooter className="flex gap-2">
            {/* Approve turns them into a seller and makes their starter shop; Reject lets them apply again */}
            <Button onClick={() => decide(u, "approved")}>Approve seller</Button>
            <Button variant="outline" onClick={() => decide(u, "rejected")}>Reject</Button>
          </CardFooter>
        </Card>
      ))}
    </div>
    </div>
  );
}