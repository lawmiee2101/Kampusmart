// Checkout form: pickup point, schedule, payment method, proof of payment, notes.
// Placing the order creates one order per shop and empties the cart.
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { placeOrders } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldGroup, FieldLabel, FieldDescription } from "@/components/ui/field";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";

export default function CheckoutPage() {
  const { user } = useAuth();
  const { items, clear } = useCart();
  const router = useRouter();

  // The buyer's checkout choices
  const [payment, setPayment] = useState<"cash" | "gcash" | "maya">("cash");
  const [pickupPoint, setPickupPoint] = useState("PUP Lagoon");
  const [schedule, setSchedule] = useState("");
  const [notes, setNotes] = useState("");
  const [proof, setProof] = useState<string>(); // payment screenshot as text (data URL)

  // Turn the uploaded screenshot into text so it can be previewed and saved with the order.
  function handleProof(file?: File) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setProof(reader.result as string);
    reader.readAsDataURL(file);
  }

  // "Place order" button: check everything, create the orders, then go to My orders.
  async function handlePlaceOrder() {
    if (!user) return router.push("/login");  // must be logged in
    if (payment !== "cash" && !proof) return toast.error("Upload your payment screenshot first.");
    try {
      await placeOrders(user.id, items, { pickupPoint, schedule, paymentMethod: payment, proofOfPayment: proof, notes });
      clear();
      toast.success("Order placed. The seller will confirm it soon.");
      router.push("/orders");
    } catch (e) {
      toast.error((e as Error).message); // e.g. "Not enough stock for Choco Chip Cookies"
    }
  }

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-6">
      <h1 className="font-display text-3xl font-bold">Checkout</h1>

      <FieldGroup>
        {/* Where to meet the seller */}
        <Field>
          <FieldLabel htmlFor="pickup">Pickup or meet-up point</FieldLabel>
          <Input id="pickup" value={pickupPoint} onChange={(e) => setPickupPoint(e.target.value)} />
        </Field>

        {/* When to meet */}
        <Field>
          <FieldLabel htmlFor="schedule">Preferred schedule</FieldLabel>
          <Input id="schedule" type="datetime-local" value={schedule} onChange={(e) => setSchedule(e.target.value)} />
        </Field>

        {/* How to pay */}
        <Field>
          <FieldLabel>Payment method</FieldLabel>
          <ToggleGroup type="single" value={payment} onValueChange={(v) => v && setPayment(v as typeof payment)}>
            <ToggleGroupItem value="cash">Cash on meet-up</ToggleGroupItem>
            <ToggleGroupItem value="gcash">GCash</ToggleGroupItem>
            <ToggleGroupItem value="maya">Maya</ToggleGroupItem>
          </ToggleGroup>
        </Field>

        {/* Screenshot upload: only shown for GCash or Maya */}
        {payment !== "cash" && (
          <Field>
            <FieldLabel htmlFor="proof">Proof of payment</FieldLabel>
            <FieldDescription>Scan the seller's QR code below, pay, then upload the screenshot.</FieldDescription>
            <Input id="proof" type="file" accept="image/*" onChange={(e) => handleProof(e.target.files?.[0])} />
            {proof && <img src={proof} alt="Your payment screenshot" className="max-h-48 rounded-md" />}
          </Field>
        )}

        {/* Optional message for the seller */}
        <Field>
          <FieldLabel htmlFor="notes">Notes for the seller</FieldLabel>
          <Textarea id="notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </Field>
      </FieldGroup>

      <Button size="lg" onClick={handlePlaceOrder} disabled={items.length === 0}>Place order</Button>
    </div>
  );
}