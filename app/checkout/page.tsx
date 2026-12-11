// Checkout form for ONE shop (/checkout?shop=ID): pickup point, schedule, payment method, proof of payment, notes.
// Each shop is checked out and paid separately, since each has its own meet-up spots and GCash/Maya QR.
// Placing the order creates that shop's order and takes only its items out of the cart.
"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { getProduct, getShops, placeOrders } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { SuspendedAlert } from "@/components/suspended-alert";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Phone, Store } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldGroup, FieldLabel, FieldDescription, FieldError } from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Empty, EmptyContent, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { QrZoom } from "@/components/qr-zoom";
import { isService } from "@/lib/format";
import type { Product, Shop } from "@/lib/types";

// Meet-ups must be at least 1 hour from now (so the seller has time to see the order and prepare)
// and at most 30 days ahead
const MIN_HOURS_AHEAD = 1;
const MAX_DAYS_AHEAD = 30;

// A date in the "2026-11-16T14:05" format the date-and-time picker uses, in local time
function toInput(d: Date) {
  // toISOString is always in UTC, so shift by the timezone first (Philippines = +8h), then keep "YYYY-MM-DDTHH:MM"
  const local = new Date(d.getTime() - d.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 16);
}
// The earliest and latest allowed meet-up times, worked out fresh each time they're used
const earliest = () => new Date(Date.now() + MIN_HOURS_AHEAD * 60 * 60_000);
const latest = () => new Date(Date.now() + MAX_DAYS_AHEAD * 24 * 60 * 60_000);

// The checkout page (/checkout?shop=ID)
export default function CheckoutPage() {
  return (
    // useSearchParams (reading ?shop= from the address) must sit inside Suspense in Next.js
    <Suspense fallback={null}>
      <Checkout />
    </Suspense>
  );
}

function Checkout() {
  // ready = done checking the login; cartItems/remove = the cart; router = for going to My orders afterwards
  const { user, ready } = useAuth();
  const { items: cartItems, remove } = useCart();
  const router = useRouter();
  // Which shop is being checked out, from the address (?shop=s1)
  const shopParam = useSearchParams().get("shop");

  // Full product and shop details for what's in the cart
  const [products, setProducts] = useState<Product[]>([]);
  const [shops, setShops] = useState<Shop[]>([]);

  // The buyer's checkout choices
  const [payment, setPayment] = useState<"cash" | "gcash" | "maya">("cash");
  const [pickupPoint, setPickupPoint] = useState("");
  const [schedule, setSchedule] = useState("");
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState<string>(); // payment screenshot as text (data URL)
  // errors = one message per field, placing = true while the order is being saved
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [placing, setPlacing] = useState(false);
  // true once the cart's products have loaded (so we don't flash "nothing to check out")
  const [loaded, setLoaded] = useState(false);

  // Load those details whenever the cart changes
  useEffect(() => {
    // Fetch every product in the cart at the same time; drop any that were deleted
    Promise.all(cartItems.map((i) => getProduct(i.productId))).then((list) => { setProducts(list.filter((p): p is Product => !!p)); setLoaded(true); });
    getShops().then(setShops);
  }, [cartItems]);

  // Match each cart line with its product (skip products that no longer exist)
  const allLines = cartItems
    .map((item) => ({ item, product: products.find((p) => p.id === item.productId) }))
    .filter((l): l is { item: typeof l.item; product: Product } => !!l.product);
  // Every shop in the cart. The one being checked out comes from ?shop=, or is the only shop in the cart
  const cartShopIds = [...new Set(allLines.map((l) => l.product.shopId))];
  const shopId = shopParam ?? (cartShopIds.length === 1 ? cartShopIds[0] : undefined);
  // Only this shop's items are checked out here; the other shops wait in the cart
  const lines = allLines.filter((l) => l.product.shopId === shopId);
  const items = lines.map((l) => l.item);
  // The shops in this cart, their suggested pickup points (no duplicates), and the total
  const cartShops = shops.filter((s) => lines.some((l) => l.product.shopId === s.id));
  // Products in the cart that the user sells themselves (sellers can't order from their own shop)
  const ownItems = lines.filter((l) => shops.find((s) => s.id === l.product.shopId)?.ownerId === user?.id);
  const pickupSuggestions = [...new Set(cartShops.flatMap((s) => s.pickupPoints))];
  const total = lines.reduce((sum, l) => sum + l.product.price * l.item.quantity, 0);
  // Services in the cart (tutoring, layouts): the time and place are for a session, not a pickup
  const allServices = lines.length > 0 && lines.every((l) => isService(l.product.category));
  const someServices = lines.some((l) => isService(l.product.category));

  // Turn the uploaded screenshot into text so it can be previewed and saved with the order.
  function handleProof(file?: File) {
    if (!file) return;
    // Big files would fill up the browser's storage, so limit screenshots to 3 MB
    if (file.size > 3_000_000) return setErrors({ ...errors, proof: "Use an image under 3 MB." });
    // Read the file as a data URL, then show it as a preview and clear any old error
    const reader = new FileReader();
    reader.onload = () => { setProof(reader.result as string); setErrors({ ...errors, proof: "" }); };
    reader.readAsDataURL(file);
  }

  // true if the logged-in account has no valid mobile number yet (e.g. a Google account that skipped
  // the sign-up details). Sellers need it to arrange the meet-up, so ordering waits until it's added.
  const needsNumber = !!user && user.role !== "admin" && !/^09\d{9}$/.test(user.contactNumber ?? "");

  // "Place order" button: check everything, create the orders, then go to My orders.
  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    // Not logged in: send them to Login first
    if (!user) {
      toast("Log in first to place your order.");
      return router.push("/login");
    }
    // Blocked cases: admin account, suspended account, or buying from your own shop
    if (user.role === "admin") return toast.error("Admin accounts can't place orders.");
    if (user.suspended) return toast.error("Your account is suspended, so you can't place orders right now.");
    if (ownItems.length) return toast.error("You can't order from your own shop. Remove your own products from the cart first.");
    if (needsNumber) return toast.error("Add your mobile number in My account first, so the seller can reach you.");
    // Check every field and collect the error messages
    const next: Record<string, string> = {};
    if (!pickupPoint.trim()) next.pickup = "Choose where you'll meet the seller.";
    if (!schedule) next.schedule = "Choose a date and time.";
    // The schedule must be within the allowed window
    else if (new Date(schedule) < earliest()) next.schedule = `Pick a time at least ${MIN_HOURS_AHEAD} hour from now, so the seller has time to prepare.`;
    else if (new Date(schedule) > latest()) next.schedule = `Pick a time within the next ${MAX_DAYS_AHEAD} days.`;
    // GCash and Maya need a screenshot; cash doesn't
    if (payment !== "cash" && !proof) next.proof = "Upload your payment screenshot.";
    setErrors(next);
    if (Object.keys(next).length) return;

    // Everything OK: create the orders (lib/api checks the stock again)
    setPlacing(true);
    try {
      await placeOrders(user.id, items, { pickupPoint: pickupPoint.trim(), schedule, paymentMethod: payment, proofOfPayment: proof, notes });
      // Order placed: take only this shop's items out of the cart
      items.forEach((i) => remove(i.productId, i.variant));
      // Other shops still in the cart: go back there to check them out next. Otherwise open My orders
      if (cartShopIds.length > 1) {
        toast.success("Order placed. Check out your other shops next.", { action: { label: "My orders", onClick: () => router.push("/orders") } });
        router.push("/cart");
      } else {
        toast.success("Order placed. The seller will confirm it soon.");
        router.push("/orders");
      }
    } catch (err) {
      // e.g. "Not enough stock for Choco Chip Cookies..." (someone bought the last one first), with a shortcut to the cart
      toast.error((err as Error).message, { action: { label: "View cart", onClick: () => router.push("/cart") } });
      setPlacing(false);
    }
  }

  // Still loading the cart's products: show nothing for that split second
  if (cartItems.length > 0 && !loaded) return null;

  // Several shops in the cart but none picked (e.g. someone typed /checkout): pick one to check out
  if (!shopId && cartShopIds.length > 1) {
    return (
      <div className="flex max-w-xl flex-col gap-4">
        <h1 className="font-display text-3xl font-bold md:text-4xl">Checkout</h1>
        <p className="text-muted-foreground">Each shop is checked out and paid separately. Pick one to start.</p>
        {cartShopIds.map((id) => (
          <Button key={id} asChild variant="outline" className="justify-start">
            <Link href={`/checkout?shop=${id}`}><Store data-icon="inline-start" /> {shops.find((s) => s.id === id)?.name ?? "Shop"}</Link>
          </Button>
        ))}
      </div>
    );
  }

  // Nothing from this shop in the cart (empty cart, or this shop's order was already placed)
  if (lines.length === 0) {
    return (
      <Empty>
        <EmptyHeader><EmptyTitle>Nothing to check out</EmptyTitle></EmptyHeader>
        <EmptyContent><Button asChild><Link href={cartItems.length ? "/cart" : "/products"}>{cartItems.length ? "Back to cart" : "Browse products"}</Link></Button></EmptyContent>
      </Empty>
    );
  }

  return (
    // noValidate: our own error messages show instead of the browser's pop-ups
    <form onSubmit={handlePlaceOrder} noValidate className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-3xl font-bold md:text-4xl">Checkout</h1>
          {/* Which shop this checkout is for */}
          <p className="flex items-center gap-1.5 text-muted-foreground"><Store className="size-4" /> {cartShops[0]?.name}</p>
          {/* Other shops still waiting in the cart */}
          {cartShopIds.length > 1 && <p className="text-sm text-muted-foreground">Your other {cartShopIds.length - 1 === 1 ? "shop is" : `${cartShopIds.length - 1} shops are`} still in your <Link href="/cart" className="underline underline-offset-2">cart</Link>, to check out separately.</p>}
        </div>
        {/* Red banner if the account is suspended (shows nothing otherwise) */}
        <SuspendedAlert blocked="place orders" />
        {/* Their own products are in the cart (e.g. added before they became a seller) */}
        {ownItems.length > 0 && (
          <Alert variant="destructive">
            <Store />
            <AlertTitle>You can&apos;t order from your own shop</AlertTitle>
            <AlertDescription>
              <p>Remove {ownItems.map((l) => l.product.name).join(", ")} from your <Link href="/cart" className="underline underline-offset-2">cart</Link> to place this order.</p>
            </AlertDescription>
          </Alert>
        )}
        {/* No mobile number on the account yet: sellers need it, so ask for it before ordering */}
        {needsNumber && (
          <Alert variant="destructive">
            <Phone />
            <AlertTitle>Add your mobile number first</AlertTitle>
            <AlertDescription>
              <p>Sellers use it to arrange your pickup or meet-up. Add it in <Link href="/account" className="underline underline-offset-2">My account</Link>, then come back to place your order.</p>
            </AlertDescription>
          </Alert>
        )}
        {/* Reminder for visitors who aren't logged in */}
        {ready && !user && (
          <p className="rounded-xl bg-accent/20 p-4 text-sm">
            You&apos;ll need to <Link href="/login" className="font-medium text-primary underline">log in</Link> before placing your order.
          </p>
        )}

        <FieldGroup>
          {/* Where to meet the seller */}
          <Field data-invalid={!!errors.pickup || undefined}>
            <FieldLabel htmlFor="pickup">{allServices ? "Session place" : someServices ? "Pickup, meet-up or session place" : "Pickup or meet-up point"}</FieldLabel>
            <Input id="pickup" className="h-11" autoComplete="off" placeholder="Any school, campus or place you agree on"
              value={pickupPoint} aria-invalid={!!errors.pickup || undefined} onChange={(e) => { setPickupPoint(e.target.value); setErrors({ ...errors, pickup: "" }); }} />
            <FieldDescription>{(pickupSuggestions.length > 0 ? "Type any meet-up spot, or tap one of the seller's spots below." : "Type any meet-up spot you and the seller agree on.") + (someServices ? " For an online session, type Online or tap it if the seller offers it." : "")}</FieldDescription>
            {/* The seller's pickup points as quick buttons */}
            {pickupSuggestions.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {pickupSuggestions.map((p) => (
                  // The picked spot turns maroon; tapping one also clears the error
                  <Button key={p} type="button" size="sm" variant={p === pickupPoint ? "default" : "outline"} onClick={() => { setPickupPoint(p); setErrors({ ...errors, pickup: "" }); }}>{p}</Button>
                ))}
              </div>
            )}
            {errors.pickup && <FieldError>{errors.pickup}</FieldError>}
          </Field>

          {/* When to meet */}
          <Field data-invalid={!!errors.schedule || undefined}>
            <FieldLabel htmlFor="schedule">{allServices ? "Preferred session time" : "Preferred schedule"}</FieldLabel>
            {/* min/max stop the date picker from offering times outside the allowed window */}
            <Input id="schedule" type="datetime-local" className="h-11" min={toInput(earliest())} max={toInput(latest())} value={schedule}
              aria-invalid={!!errors.schedule || undefined} onChange={(e) => { setSchedule(e.target.value); setErrors({ ...errors, schedule: "" }); }} />
            {errors.schedule ? <FieldError>{errors.schedule}</FieldError> : <FieldDescription>At least 1 hour from now, so the seller has time to prepare.</FieldDescription>}
          </Field>

          {/* How to pay */}
          <Field>
            <FieldLabel>Payment method</FieldLabel>
            {/* Cash / GCash / Maya (only one can be picked) */}
            {/* v && ... ignores clicking the picked option again, so one method is always chosen */}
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
              <div className="grid max-w-xs gap-3">
                {/* This shop's QR card, with how much to pay */}
                {cartShops.map((s) => {
                  // How much this shop gets: its items' prices x quantities, added up
                  const due = lines.filter((l) => l.product.shopId === s.id).reduce((n, l) => n + l.product.price * l.item.quantity, 0);
                  return (
                    <div key={s.id} className="flex flex-col items-center gap-2 rounded-xl border bg-card p-4 text-center">
                      <span className="font-display font-semibold">{s.name}</span>
                      {/* The shop's QR (tap to enlarge), or their number if they haven't added one */}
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
              {/* Preview of the uploaded screenshot */}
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
          <Button type="submit" size="lg" disabled={placing || user?.role === "admin" || !!user?.suspended || ownItems.length > 0 || needsNumber}>{placing ? "Placing order..." : "Place order"}</Button>
        </CardContent>
      </Card>
    </form>
  );
}
