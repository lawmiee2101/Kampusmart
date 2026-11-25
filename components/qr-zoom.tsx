// A QR code thumbnail you can tap to see full size, so it's easy to scan from another phone.
"use client";

import Image from "next/image";
import { Maximize2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

// src = the QR image, shopName = shown as the title, amount = optional total to pay, className = thumbnail size
export function QrZoom({ src, shopName, amount, className }: { src: string; shopName: string; amount?: number; className?: string }) {
  return (
    <Dialog>
      {/* Small QR thumbnail; tap it to open the big one */}
      <DialogTrigger asChild>
        <button type="button" aria-label={`Show ${shopName}'s QR code full size`}
          className={cn("group relative block overflow-hidden rounded-lg border bg-white transition hover:border-primary hover:shadow-md", className)}>
          <Image src={src} alt={`GCash / Maya QR code for ${shopName}`} fill sizes="160px" className="object-contain p-1" />
          <span className="absolute bottom-1.5 right-1.5 grid size-7 place-items-center rounded-full bg-background/90 shadow transition group-hover:scale-110">
            <Maximize2 className="size-3.5" />
          </span>
        </button>
      </DialogTrigger>
      {/* Full-size QR pop-up */}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{shopName}</DialogTitle>
          <DialogDescription>
            {/* Only mention the amount when one was passed in (checkout passes it; the shop page doesn't) */}
            Scan with GCash or Maya{amount != null && <> and pay <span className="font-semibold text-foreground">₱{amount.toLocaleString()}</span></>}.
          </DialogDescription>
        </DialogHeader>
        {/* Big QR on white so phone scanners can read it */}
        <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-xl border bg-white">
          <Image src={src} alt={`GCash / Maya QR code for ${shopName}, full size`} fill sizes="400px" className="object-contain p-3" />
        </div>
        <p className="text-center text-xs text-muted-foreground">Tip: take a screenshot to scan it from your gallery.</p>
      </DialogContent>
    </Dialog>
  );
}
