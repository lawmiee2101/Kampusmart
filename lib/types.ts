// The "blueprints" for KampusMart's data. Every user, shop, product and order
// must match one of these shapes, and TypeScript warns us if a field is missing.

// Which part of the site a user can open.
export type Role = "buyer" | "seller" | "admin";

// A person with an account. Sellers also go through verification (sellerStatus).
export type User = {
  id: string;
  name: string;
  email: string;
  studentNumber?: string;
  contactNumber: string;
  course?: string;
  role: Role;
  sellerStatus?: "none" | "pending" | "approved" | "rejected";
  studentIdPhoto?: string;   // uploaded student ID, checked by the admin
  suspended?: boolean;       // set by an admin: can browse, but can't list products, order or apply to sell
};

// The six product categories shown in the catalog.
export type Category =
  | "Food" | "Clothing" | "Crafts" | "Accessories" | "School Supplies" | "Services";

// A seller's store page.
export type Shop = {
  id: string;
  ownerId: string;             // the seller's user id
  kind?: "personal" | "shop";  // "personal" = an individual selling as themselves; default is a named shop
  name: string;
  logo?: string;               // optional: shops without a logo show their initials
  description: string;
  contactNumber: string;       // shown on the shop page, since there's no in-app chat
  category: Category;
  pickupPoints: string[];      // e.g. "PUP Lagoon", "Main Building lobby"
  paymentQr?: string;          // GCash/Maya QR image
  facebookUrl?: string;        // optional link to the seller's Facebook page or profile
};

// One item for sale. New products start as "pending" until an admin approves them.
export type Product = {
  id: string;
  shopId: string;
  name: string;
  photos: string[];                 // image.jpg
  description: string;
  price: number;               // in pesos
  stock: number;
  category: Category;
  variants?: string[];         // "Small", "Ube", ...
  status: "pending" | "approved" | "removed";
  createdAt: string;
};

// One line in the buyer's cart.
export type CartItem = { productId: string; quantity: number; variant?: string };

// The five order stages from our proposal.
export type OrderStatus =
  | "Pending" | "Confirmed" | "Ready for Pickup" | "Completed" | "Cancelled";

// A placed order. Each order belongs to one shop; item names and prices are
// copied in so old orders don't change if the seller edits a product later.
export type Order = {
  id: string;
  buyerId: string;
  shopId: string;
  items: { productId: string; name: string; price: number; quantity: number; variant?: string }[];
  total: number;
  pickupPoint: string;
  schedule: string;
  paymentMethod: "cash" | "gcash" | "maya";
  proofOfPayment?: string;     // screenshot for GCash/Maya
  notes?: string;
  status: OrderStatus;
  createdAt: string;
};

// A notice posted by the admin on the home page.
export type Announcement = { id: string; title: string; body: string; createdAt: string };

// What a report can be about: a buyer reports a shop or product, a seller reports a buyer.
export type ReportTargetType = "shop" | "product" | "buyer";

// A complaint about a shop, product or buyer, handled by the admin.
export type Report = {
  id: string;
  reporterId: string;
  target: { type: ReportTargetType; id: string };
  reason: string;
  status: "open" | "resolved";
  resolvedAt?: string;  // when an admin resolved it; hidden from the dashboard 30 days later
};

