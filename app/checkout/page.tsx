// Checkout form: pickup point, schedule, payment method, proof of payment, notes.
// Placing the order creates one order per shop and empties the cart.
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { getProduct, getShops, placeOrders } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { SuspendedAlert } from "@/components/suspended-alert";
import { useCart } from "@/lib/cart-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { QrZoom } from "@/components/qr-zoom";
import type { Product, Shop } from "@/lib/types";

// "2026-11-16T14:05" for the current minute, used as the earliest allowed schedule
function nowForInput() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

// The checkout page (/checkout)
export default function CheckoutPage() {
  const { user, ready } = useAuth();
  const { items, clear } = useCart();
  const router = useRouter();

  // Full product and shop details for what's in the cart
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);

  // The buyer's checkout choices
  const [payment, setPayment] = useState<"cash" | "gcash" | "maya">("cash");
  const [pickupPoint, setPickupPoint] = useState("");
  const [schedule, setSchedule] = useState("");
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState<string>(); // payment screenshot as text (data URL)
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);

  // Load those details whenever the cart changes
  useEffect(() => {
    Promise.all(items.map((i) => getProduct(i.productId))).then((list) => setProducts(list.filter((p): p is Product => !!p)));
    getShops().then(setShops);
  }, [items]);

  // Match each cart line with its product (skip products that no longer exist)
  const lines = items
    .map((item) => ({ item, product: products.find((p) => p.id === item.productId) }))
    .filter((l): l is { item: typeof l.item; product: Product } => !!l.product);
  // The shops in this cart, their suggested pickup points (no duplicates), and the total
  const cartShops = shops.filter((s) => lines.some((l) => l.product.shopId === s.id));
  const pickupSuggestions = [...new Set(cartShops.flatMap((s) => s.pickupPoints))];
  const total = lines.reduce((sum, l) => sum + l.product.price * l.item.quantity, 0);

  // Turn the uploaded screenshot into text so it can be previewed and saved with the order.
  function handleProof(file?: File) {
    if (!file) return;
    if (file.size > 3_000_000) return setErrors({ ...errors, proof: "Use an image under 3 MB." });
    const reader = new FileReader();
    reader.onload = () => { setProof(reader.result as string); setErrors({ ...errors, proof: "" }); };
    reader.readAsDataURL(file);
  }

  // "Place order" button: check everything, create the orders, then go to My orders.
  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast("Log in first to place your order.");
      return router.push("/login");
    }
    if (user.suspended) return toast.error("Your account is suspended, so you can't place orders right now.");
    // Check every field and collect the error messages
    const next: Record<string, string> = {};
    if (!pickupPoint.trim()) next.pickup = "Choose where you'll meet the seller.";
    if (!schedule) next.schedule = "Choose a date and time.";
    else if (new Date(schedule) < new Date()) next.schedule = "Pick a time in the future.";
    if (payment !== "cash" && !proof) next.proof = "Upload your payment screenshot.";
    setErrors(next);
    if (Object.keys(next).length) return;

    // Everything OK: create the orders (lib/api checks the stock again)
    setPlacing(true);
    try {
      await placeOrders(user.id, items, { pickupPoint: pickupPoint.trim(), schedule, paymentMethod: payment, proofOfPayment: proof, notes });
      clear();
      toast.success("Order placed. The seller will confirm it soon.");
      router.push("/orders");
    } catch (err) {
      toast.error((err as Error).message); // e.g. "Not enough stock for Choco Chip Cookies"
      setPlacing(false);
    }
  }

  // Empty cart: nothing to check out
  if (items.length === 0) {
    return (
      <Empty>
        <EmptyHeader><EmptyTitle>Nothing to check out</EmptyTitle></EmptyHeader>
        <EmptyContent><Button asChild><Link href="/products">Browse products</Link></Button></EmptyContent>
      </Empty>
    );
  }

  return (
    <form onSubmit={handlePlaceOrder} noValidate className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div className="flex flex-col gap-6">
        <h1 className="font-display text-3xl font-bold md:text-4xl">Checkout</h1>
        <SuspendedAlert blocked="place orders" />
        {/* Reminder for visitors who aren't logged in */}
        {ready && !user && (
          <p className="rounded-xl bg-accent/20 p-4 text-sm">
            You&apos;ll need to <Link href="/login" className="font-medium text-primary underline">log in</Link> before placing your order.
          </p>
        )}

        <FieldGroup>
          {/* Where to meet the seller */}
          <Field data-invalid={!!errors.pickup || undefined}>
            <FieldLabel htmlFor="pickup">Pickup or meet-up point</FieldLabel>
            <Input id="pickup" list="pickup-points" className="h-11" placeholder="Any school, campus or place you agree on"
              value={pickupPoint} aria-invalid={!!errors.pickup || undefined} onChange={(e) => { setPickupPoint(e.target.value); setErrors({ ...errors, pickup: "" }); }} />
            {/* Suggestions shown while typing */}
            <datalist id="pickup-points">{pickupSuggestions.map((p) => <option key={p} value={p} />)}</datalist>
            <FieldDescription>Type any meet-up spot, or tap one the seller suggests.</FieldDescription>
            {/* The seller's pickup points as quick buttons */}
            {pickupSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {pickupSuggestions.map((p) => (
                  <Button key={p} type="button" size="sm" variant={p === pickupPoint ? "default" : "outline"} onClick={() => { setPickupPoint(p); setErrors({ ...errors, pickup: "" }); }}>{p}</Button>
                ))}
              </div>
            )}
            {errors.pickup && <FieldError>{errors.pickup}</FieldError>}
          </Field>

          {/* When to meet */}
          <Field data-invalid={!!errors.schedule || undefined}>
            <FieldLabel htmlFor="schedule">Preferred schedule</FieldLabel>
            <Input id="schedule" type="datetime-local" className="h-11" min={nowForInput()} value={schedule}
              aria-invalid={!!errors.schedule || undefined} onChange={(e) => { setSchedule(e.target.value); setErrors({ ...errors, schedule: "" }); }} />
            {errors.schedule && <FieldError>{errors.schedule}</FieldError>}
          </Field>

          {/* How to pay */}
          <Field>
            <FieldLabel>Payment method</FieldLabel>
            {/* Cash / GCash / Maya (only one can be picked) */}
            <ToggleGroup type="single" variant="outline" value={payment} onValueChange={(v) => v && setPayment(v as typeof payment)} className="flex-wrap">
              <ToggleGroupItem value="cash" className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">Cash on meet-up</ToggleGroupItem>
              <ToggleGroupItem value="gcash" className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">GCash</ToggleGroupItem>
              <ToggleGroupItem value="maya" className="data-[state=on]:bg-primary data-[state=on]:text-primary-foreground">Maya</ToggleGroupItem>
            </ToggleGroup>
          </Field>

          {/* QR codes + screenshot upload: only for GCash or Maya */}
          {payment !== "cash" && (
            <Field data-invalid={!!errors.proof || undefined}>
              <FieldLabel htmlFor="proof">Proof of payment</FieldLabel>
              <FieldDescription>Tap the seller&apos;s QR code to see it full size, pay the amount, then upload the screenshot.</FieldDescription>
              <div className="grid gap-3 sm:grid-cols-2">
                {/* One QR card per shop, with how much to pay that shop */}
                {cartShops.map((s) => {
                  const due = lines.filter((l) => l.product.shopId === s.id).reduce((n, l) => n + l.product.price * l.item.quantity, 0);
                  return (
                    <div key={s.id} className="flex flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center">
                      <span className="font-display font-semibold">{s.name}</span>
                      {s.paymentQr
                        ? <QrZoom src={s.paymentQr} shopName={s.name} amount={due} className="size-40" />
                        : <span className="text-sm text-muted-foreground">No QR yet. Message {s.contactNumber}.</span>}
                      <span className="text-sm">Pay <span className="font-semibold tabular-nums">₱{due.toLocaleString()}</span></span>
                    </div>
                  );
                })}
              </div>
              {/* Upload the payment screenshot */}
              <Input id="proof" type="file" accept="image/*" onChange={(e) => handleProof(e.target.files?.[0])} />
              {/* eslint-disable-next-line @next/next/no-img-element -- a local preview of the uploaded file, which next/image can't optimize */}
              {proof && <img src={proof} alt="Your payment screenshot" className="max-h-48 self-start rounded-md border" />}
              {errors.proof && <FieldError>{errors.proof}</FieldError>}
            </Field>
          )}

          {/* Optional message for the seller */}
          <Field>
            <FieldLabel htmlFor="notes">Notes for the seller (optional)</FieldLabel>
            <Textarea id="notes" placeholder="e.g. I'll be wearing a maroon jacket" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
        </FieldGroup>
      </div>

      {/* Order summary */}
      <Card className="lg:sticky lg:top-24">
        <CardHeader><CardTitle className="font-display">Your order</CardTitle></CardHeader>
        <CardContent className="flex flex-col gap-3">
          {/* Each item and its line total */}
          {lines.map(({ item, product }) => (
            <div key={product.id + (item.variant ?? "")} className="flex justify-between gap-3 text-sm">
              <span className="min-w-0">{item.quantity} × {product.name}{item.variant && <span className="text-muted-foreground"> ({item.variant})</span>}</span>
              <span className="shrink-0 tabular-nums">₱{(product.price * item.quantity).toLocaleString()}</span>
            </div>
          ))}
          <div className="flex items-baseline justify-between border-t pt-3">
            <span className="font-medium">Total</span>
            <span className="font-display text-2xl font-bold tabular-nums">₱{total.toLocaleString()}</span>
          </div>
          {/* Submits the form (disabled while placing, so it can't be clicked twice) */}
          <Button type="submit" size="lg" disabled={placing || !!user?.suspended}>{placing ? "Placing order..." : "Place order"}</Button>
        </CardContent>
      </Card>
    </form>
  );
}
