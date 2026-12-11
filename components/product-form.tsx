// Add / edit product form used in the seller dashboard (opens in a dialog).
"use client";

import { useState } from "react";
import Image from "next/image";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { saveProduct } from "@/lib/api";
import { fileToDataUrl } from "@/lib/image";
import { isService } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type { Category, Product } from "@/lib/types";

// Choices for the Category dropdown
const categories: Category[] = ["Food", "Clothing", "Crafts", "Accessories", "School Supplies", "Services"];

// shopId = which shop the product belongs to, product = the product to edit (none = adding a new one),
// open/onOpenChange = show or hide the pop-up, onSaved = tells the page to reload its list
export function ProductForm({ shopId, product, open, onOpenChange, onSaved }: {
  shopId: string; product?: Product; open: boolean; onOpenChange: (v: boolean) => void; onSaved: () => void;
}) {
  // Starting values: the product being edited, or blanks for a new one
  const [form, setForm] = useState(() => ({
    name: product?.name ?? "", description: product?.description ?? "",
    price: product ? String(product.price) : "", stock: product ? String(product.stock) : "",
    category: product?.category ?? ("Food" as Category), variants: product?.variants?.join(", ") ?? "",
    photos: product?.photos ?? [],
  }));
  // Services (tutoring, layouts, commissions) get service wording: open slots, choices
  const service = isService(form.category);
  // One error message per box, e.g. { price: "Enter a price above ₱0." }
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Turn the picked photo files into data URLs (max 4 photos)
  async function addPhotos(files: FileList | null) {
    if (!files) return;
    try {
      // Only take as many files as there's room for (4 minus the photos already added), shrink each one
      const urls = await Promise.all([...files].slice(0, 4 - form.photos.length).map((f) => fileToDataUrl(f)));
      setForm((f) => ({ ...f, photos: [...f.photos, ...urls] }));
    } catch (e) { toast.error((e as Error).message); }
  }

  // Check the inputs, then save the product
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // The boxes hold text, so turn price and stock into numbers before checking them
    const price = Number(form.price), stock = Number(form.stock);
    const next: Record<string, string> = {};
    if (!form.name.trim()) next.name = "Give your product a name.";
    if (!(price > 0)) next.price = "Enter a price above ₱0.";
    if (!Number.isInteger(stock) || stock < 0) next.stock = "Enter a whole number, 0 or more.";
    if (form.photos.length === 0) next.photos = "Add at least one photo.";
    // Show the errors; stop here if there are any
    setErrors(next);
    if (Object.keys(next).length) return;

    // "Small, Large" becomes ["Small", "Large"]
    const variants = form.variants.split(",").map((v) => v.trim()).filter(Boolean);
    try {
      // Save it (new products start as pending), or show the error if saving failed (e.g. storage full)
      await saveProduct({
        id: product?.id, shopId, name: form.name.trim(), description: form.description.trim(), price, stock,
        category: form.category, photos: form.photos, variants: variants.length ? variants : undefined,
      });
    } catch (err) {
      toast.error((err as Error).message);
      return;
    }
    // Close the pop-up and let the page reload its products
    toast.success(product ? "Product updated." : "Product added. An admin will review it before it appears in the shop.");
    onOpenChange(false);
    onSaved();
  }

  // Shortcut: set("name") makes the onChange for the Name box
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">{product ? (service ? "Edit service" : "Edit product") : (service ? "Add a service" : "Add a product")}</DialogTitle>
          <DialogDescription>{product ? "Changes show up right away." : "New products are checked by an admin first."}</DialogDescription>
        </DialogHeader>
        {/* noValidate turns off the browser's own pop-up warnings, so our error messages show instead */}
        <form onSubmit={submit} noValidate>
          <FieldGroup>
            {/* Photos: thumbnails with remove buttons, plus an "add" tile */}
            <Field data-invalid={!!errors.photos || undefined}>
              <FieldLabel>Photos (up to 4)</FieldLabel>
              <div className="flex flex-wrap gap-2">
                {/* One thumbnail per photo, each with an X button that removes it */}
                {form.photos.map((src, i) => (
                  <div key={i} className="relative size-20 overflow-hidden rounded-lg bg-muted">
                    <Image src={src} alt="" fill sizes="80px" className="object-cover" unoptimized={src.startsWith("data:")} />
                    <button type="button" aria-label="Remove photo" onClick={() => setForm({ ...form, photos: form.photos.filter((_, j) => j !== i) })}
                      className="absolute right-1 top-1 grid size-6 place-items-center rounded-full bg-background/90"><X className="size-3.5" /></button>
                  </div>
                ))}
                {/* The dashed "+" tile is a label wrapped around a hidden file input, so clicking it opens the file picker */}
                {form.photos.length < 4 && (
                  <label className="grid size-20 cursor-pointer place-items-center rounded-lg border-2 border-dashed text-muted-foreground transition hover:border-primary hover:text-primary has-focus-visible:border-ring has-focus-visible:ring-3 has-focus-visible:ring-ring/50">
                    <ImagePlus className="size-6" />
                    <span className="sr-only">Add photos</span>
                    <input type="file" accept="image/*" multiple className="sr-only" onChange={(e) => addPhotos(e.target.files)} />
                  </label>
                )}
              </div>
              {errors.photos && <FieldError>{errors.photos}</FieldError>}
            </Field>
            {/* Product name */}
            <Field data-invalid={!!errors.name || undefined}>
              <FieldLabel htmlFor="p-name">Name</FieldLabel>
              <Input id="p-name" value={form.name} onChange={set("name")} />
              {errors.name && <FieldError>{errors.name}</FieldError>}
            </Field>
            {/* Price and stock side by side */}
            <div className="grid grid-cols-2 gap-4">
              <Field data-invalid={!!errors.price || undefined}>
                <FieldLabel htmlFor="p-price">Price (₱)</FieldLabel>
                <Input id="p-price" type="number" min={1} inputMode="decimal" value={form.price} onChange={set("price")} />
                {errors.price ? <FieldError>{errors.price}</FieldError>
                  : product && <FieldDescription>Orders already placed keep their old price.</FieldDescription>}
              </Field>
              <Field data-invalid={!!errors.stock || undefined}>
                {/* Services count open slots (sessions or jobs they can take) instead of items */}
                <FieldLabel htmlFor="p-stock">{service ? "Open slots" : "Stock"}</FieldLabel>
                <Input id="p-stock" type="number" min={0} inputMode="numeric" value={form.stock} onChange={set("stock")} />
                {errors.stock ? <FieldError>{errors.stock}</FieldError>
                  : service && <FieldDescription>Sessions or jobs you can take. Goes down by 1 each booking.</FieldDescription>}
              </Field>
            </div>
            <Field>
              {/* Category dropdown */}
              <FieldLabel htmlFor="p-category">Category</FieldLabel>
              <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v as Category })}>
                <SelectTrigger id="p-category" className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{categories.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </Field>
            <Field>
              {/* Optional sizes / flavors / colors */}
              <FieldLabel htmlFor="p-variants">{service ? "Choices (optional)" : "Options (optional)"}</FieldLabel>
              <Input id="p-variants" placeholder={service ? "Algebra, Calculus, Statistics" : "Small, Medium, Large"} value={form.variants} onChange={set("variants")} />
              <FieldDescription>{service ? "Separate subjects, packages or session lengths with commas." : "Separate sizes, flavors or colors with commas."}</FieldDescription>
            </Field>
            <Field>
              {/* Description */}
              <FieldLabel htmlFor="p-desc">Description</FieldLabel>
              <Textarea id="p-desc" value={form.description} onChange={set("description")} />
            </Field>
            {/* Cancel and Save buttons */}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit">{product ? "Save changes" : "Add product"}</Button>
            </div>
          </FieldGroup>
        </form>
      </DialogContent>
    </Dialog>
  );
}
