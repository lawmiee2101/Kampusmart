// "View proof" button that opens the buyer's GCash/Maya screenshot in a pop-up.
// (Browsers block opening uploaded images in a new tab, so we show it here instead.)
"use client";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

// src = the screenshot (saved as a data URL), orderId = shown in the pop-up title
export function ProofDialog({ src, orderId }: { src: string; orderId: string }) {
  return (
    <Dialog>
      {/* The "View proof" link that opens the pop-up */}
      <DialogTrigger asChild><Button size="sm" variant="link" className="h-auto px-0">View proof</Button></DialogTrigger>
      <DialogContent>
        {/* Title + which order this proof is for */}
        <DialogHeader>
          <DialogTitle>Proof of payment</DialogTitle>
          <DialogDescription>Order #{orderId}</DialogDescription>
        </DialogHeader>
        {/* eslint-disable-next-line @next/next/no-img-element -- uploaded screenshot stored as a data URL */}
        <img src={src} alt={`Payment screenshot for order ${orderId}`} className="max-h-[70dvh] w-full rounded-md object-contain" />
      </DialogContent>
    </Dialog>
  );
}
