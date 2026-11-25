// Seller's shop profile: name, logo, description, category, contact, pickup points and payment QR code.
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { getShopByOwner, removeShop, saveShop } from "@/lib/api";
import { ConfirmButton } from "@/components/confirm-button";
import { useAuth } from "@/lib/auth-context";
import { fileToDataUrl } from "@/lib/image";
import { normalizeFacebookUrl } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Category, Shop } from "@/lib/types";

// Choices for the Main category dropdown
const categories: Category[] = ["Food", "Clothing", "Crafts", "Accessories", "School Supplies", "Services"];

// The seller's shop profile page (/seller/shop)
export default function ShopProfilePage() {
  // refreshUser reloads their account after closing the shop (they become a buyer again)
  const { user, refreshUser } = useAuth();
  const router = useRouter();
  const [shop, setShop] = useState<Shop>();
  // The pickup point being typed, and an error message for each box
  const [newPoint, setNewPoint] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Load this seller's shop
  useEffect(() => { if (user) getShopByOwner(user.id).then(setShop); }, [user]);
  // Still loading
  if (!shop) return <p className="text-muted-foreground">Loading your shop...</p>;

  // Change some fields of the shop (only on screen until they press Save)
  const update = (patch: Partial<Shop>) => setShop({ ...shop, ...patch });
  // true = selling as themselves, so labels say "photo" and "name" instead of "logo" and "shop name"
  const personal = shop.kind === "personal";

  // Logo or QR upload: shrink the photo and put it in the form
  async function upload(file: File | undefined, key: "logo" | "paymentQr") {
    if (!file) return;
    // Logos are shrunk to 400px, QR codes to 700px (bigger, so phones can still scan them)
    try { update({ [key]: await fileToDataUrl(file, key === "logo" ? 400 : 700) }); }
    catch (e) { toast.error((e as Error).message); }
  }

  // Add the typed pickup point (skips blanks and duplicates)
  function addPoint() {
    const p = newPoint.trim();
    if (p && !shop!.pickupPoints.includes(p)) update({ pickupPoints: [...shop!.pickupPoints, p] });
    setNewPoint("");
  }

  // Check the form, then save the shop
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!shop!.name.trim()) next.name = personal ? "Enter the name buyers will see." : "Your shop needs a name.";
    if (shop!.pickupPoints.length === 0) next.pickup = "Add at least one pickup point.";
    if (!/^09\d{9}$/.test(shop!.contactNumber)) next.contact = "Use an 11-digit mobile number starting with 09.";
    // Adds https:// if missing; null means it isn't a Facebook link
    const fb = normalizeFacebookUrl(shop!.facebookUrl ?? "");
    if (fb === null) next.facebook = "Paste a facebook.com link, e.g. facebook.com/yourpage.";
    setErrors(next);
    if (Object.keys(next).length) return;
    // Save with the name trimmed and the cleaned-up Facebook link (empty = no link)
    const saved = { ...shop!, name: shop!.name.trim(), facebookUrl: fb || undefined };
    await saveShop(saved);
    setShop(saved);
    toast.success("Shop profile saved.");
  }

  // Close the shop for good: the seller goes back to being a buyer
  async function closeShop() {
    if (!shop) return;
    try {
      await removeShop(shop.id);
      // Reload their account: they're a buyer again, so the seller links disappear
      await refreshUser();
      toast.success("Your shop is closed. You can apply to sell again anytime.");
      router.push("/");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't close your shop.");
    }
  }

  return (
    <div className="flex max-w-2xl flex-col gap-10">
    <form onSubmit={submit} noValidate className="flex flex-col gap-6">
      {/* Title + link to see the page the way buyers do */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="font-display text-3xl font-bold">{personal ? "Seller profile" : "Shop profile"}</h1>
        <Button asChild variant="outline"><Link href={`/shops/${shop.id}`}>{personal ? "View my page" : "View my shop"}</Link></Button>
      </div>
      <FieldGroup>
        {/* Sell as yourself, or under a shop name */}
        <Field>
          <FieldLabel>I sell as</FieldLabel>
          <div role="radiogroup" className="grid grid-cols-2 gap-2">
            {([["personal", "Just me", "Your name and photo"], ["shop", "A shop", "A shop name and logo"]] as const).map(([value, label, hint]) => (
              // Picking "Just me" also sets the name to the seller's own name
              <button key={value} type="button" role="radio" aria-checked={(shop.kind ?? "shop") === value}
                onClick={() => update({ kind: value, ...(value === "personal" && user ? { name: user.name } : {}) })}
                className="flex flex-col items-start rounded-lg border px-3 py-3 text-left transition aria-checked:border-primary aria-checked:bg-primary/10 hover:border-primary">
                <span className="text-sm font-semibold">{label}</span>
                <span className="text-xs text-muted-foreground">{hint}</span>
              </button>
            ))}
          </div>
        </Field>
        <Field>
          {/* Photo / logo with upload and remove buttons */}
          <FieldLabel>{personal ? "Profile photo" : "Logo"}</FieldLabel>
          <div className="flex items-center gap-4">
            <div className="relative grid size-20 place-items-center overflow-hidden rounded-full bg-muted font-display text-xl font-bold ring-2 ring-accent">
              {/* The photo/logo, or the first 2 letters of the name if there isn't one */}
              {shop.logo ? <Image src={shop.logo} alt="" fill sizes="80px" className="object-cover" /> : shop.name.slice(0, 2)}
            </div>
            {/* The label is the visible "Upload" button; the real file input inside it is hidden */}
            <label className="group cursor-pointer">
              <span className="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition hover:bg-muted group-has-focus-visible:border-ring group-has-focus-visible:ring-3 group-has-focus-visible:ring-ring/50"><ImagePlus className="size-4" /> {personal ? "Upload photo" : "Upload logo"}</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0], "logo")} />
            </label>
            {/* Remove only shows when there's a logo */}
            {shop.logo && <Button type="button" variant="ghost" size="sm" onClick={() => update({ logo: undefined })}>Remove</Button>}
          </div>
        </Field>
        {/* Name buyers see */}
        <Field data-invalid={!!errors.name || undefined}>
          <FieldLabel htmlFor="s-name">{personal ? "Name buyers see" : "Shop name"}</FieldLabel>
          <Input id="s-name" value={shop.name} onChange={(e) => update({ name: e.target.value })} />
          {errors.name && <FieldError>{errors.name}</FieldError>}
        </Field>
        <Field>
          {/* Description */}
          <FieldLabel htmlFor="s-desc">Description</FieldLabel>
          <Textarea id="s-desc" value={shop.description} onChange={(e) => update({ description: e.target.value })} placeholder="What do you sell, and what makes it special?" />
        </Field>
        {/* Category and contact number side by side */}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="s-cat">Main category</FieldLabel>
            <Select value={shop.category} onValueChange={(v) => update({ category: v as Category })}>
              <SelectTrigger id="s-cat" className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </Field>
          <Field data-invalid={!!errors.contact || undefined}>
            <FieldLabel htmlFor="s-contact">Contact number</FieldLabel>
            <Input id="s-contact" inputMode="numeric" value={shop.contactNumber} onChange={(e) => update({ contactNumber: e.target.value })} />
            {errors.contact && <FieldError>{errors.contact}</FieldError>}
          </Field>
        </div>
        {/* Optional Facebook link (checked when saving) */}
        <Field data-invalid={!!errors.facebook || undefined}>
          <FieldLabel htmlFor="s-fb">Facebook page or profile (optional)</FieldLabel>
          <Input id="s-fb" type="url" inputMode="url" placeholder="facebook.com/yourpage" value={shop.facebookUrl ?? ""}
            onChange={(e) => update({ facebookUrl: e.target.value })} />
          <FieldDescription>Buyers can open it from your page to see more of your work.</FieldDescription>
          {errors.facebook && <FieldError>{errors.facebook}</FieldError>}
        </Field>
        {/* Pickup points: each one is a chip with an X, plus a box to add more (Enter works too) */}
        <Field data-invalid={!!errors.pickup || undefined}>
          <FieldLabel htmlFor="s-point">Pickup or meet-up points</FieldLabel>
          <div className="flex flex-wrap gap-2">
            {shop.pickupPoints.map((p) => (
              <span key={p} className="flex items-center gap-1 rounded-full border bg-card py-1 pl-3 pr-1 text-sm">
                {p}
                {/* The x button removes this pickup point from the list */}
                <button type="button" aria-label={`Remove ${p}`} className="grid size-6 place-items-center rounded-full hover:bg-muted"
                  onClick={() => update({ pickupPoints: shop.pickupPoints.filter((x) => x !== p) })}><X className="size-3.5" /></button>
              </span>
            ))}
          </div>
          <div className="flex gap-2">
            <Input id="s-point" placeholder="e.g. Library entrance" value={newPoint} onChange={(e) => setNewPoint(e.target.value)}
              // Pressing Enter adds the point instead of submitting the whole form
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addPoint(); } }} />
            <Button type="button" variant="outline" onClick={addPoint}>Add</Button>
          </div>
          <FieldDescription>Any school, campus or public place where you can meet buyers.</FieldDescription>
          {errors.pickup && <FieldError>{errors.pickup}</FieldError>}
        </Field>
        <Field>
          {/* The payment QR buyers scan at checkout */}
          <FieldLabel>GCash / Maya QR code</FieldLabel>
          <div className="flex items-center gap-4">
            <div className="relative grid size-28 place-items-center overflow-hidden rounded-lg border bg-muted text-center text-xs text-muted-foreground">
              {/* Current QR, or "No QR yet" */}
              {shop.paymentQr ? <Image src={shop.paymentQr} alt="Your payment QR code" fill sizes="112px" className="object-contain" /> : "No QR yet"}
            </div>
            {/* Hidden file input inside a styled label, same as the logo upload */}
            <label className="group cursor-pointer">
              <span className="inline-flex h-9 items-center gap-2 rounded-lg border px-3 text-sm font-medium transition hover:bg-muted group-has-focus-visible:border-ring group-has-focus-visible:ring-3 group-has-focus-visible:ring-ring/50"><ImagePlus className="size-4" /> Upload QR</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => upload(e.target.files?.[0], "paymentQr")} />
            </label>
          </div>
          <FieldDescription>Buyers scan this at checkout when paying with GCash or Maya.</FieldDescription>
        </Field>
      </FieldGroup>
      {/* Save everything */}
      <Button type="submit" size="lg" className="self-start">Save shop profile</Button>
    </form>

    {/* Close the shop (asks first) */}
    <section className="flex flex-col gap-3 rounded-2xl border border-destructive/30 p-5">
      <h2 className="font-display text-lg font-bold">{personal ? "Stop selling" : "Close my shop"}</h2>
      <p className="text-sm text-muted-foreground">
        This deletes your {personal ? "seller page" : "shop"}, all your products and your finished orders, and turns your account back into a buyer account.
        Finish or cancel any open orders first. You can apply to sell again later.
      </p>
      <ConfirmButton
        title={personal ? "Stop selling?" : `Close ${shop.name}?`}
        description="Your products and finished orders will be deleted. This can't be undone."
        confirmLabel={personal ? "Stop selling" : "Close shop"}
        onConfirm={closeShop}
      >
        <Button type="button" variant="destructive" size="lg" className="self-start">
          {personal ? "Stop selling" : "Close my shop"}
        </Button>
      </ConfirmButton>
    </section>
    </div>
  );
}
