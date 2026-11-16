// All data reads and saves go through here. A real backend only changes this file.

import { load, save } from "./storage";
import { seedProducts, seedShops, seedUsers, seedAnnouncements } from "@/data/seed";
import type { Product, Shop, Order, OrderStatus, User, CartItem, Announcement } from "./types";

// Short random ID for new items
const id = () => crypto.randomUUID().slice(0, 8);

// ---------- Products ----------

// Catalog: approved products, with search and filters
export async function getProducts(filter?: { q?: string; category?: string; min?: number; max?: number; shopId?: string }) {
  let list = load<Product[]>("products", seedProducts).filter((p) => p.status === "approved");
  if (filter?.q) list = list.filter((p) => p.name.toLowerCase().includes(filter.q!.toLowerCase()));
  if (filter?.category) list = list.filter((p) => p.category === filter.category);
  if (filter?.shopId) list = list.filter((p) => p.shopId === filter.shopId);
  if (filter?.min != null) list = list.filter((p) => p.price >= filter.min!);
  if (filter?.max != null) list = list.filter((p) => p.price <= filter.max!);
  return list;
}

// One product by id
export async function getProduct(productId: string) {
  return load<Product[]>("products", seedProducts).find((p) => p.id === productId);
}

// Seller adds (as pending) or edits a product
export async function saveProduct(p: Omit<Product, "id" | "createdAt" | "status"> & { id?: string }) {
  const all = load<Product[]>("products", seedProducts);
  if (p.id) {
    save("products", all.map((x) => (x.id === p.id ? { ...x, ...p } : x)));
  } else {
    save("products", [...all, { ...p, id: id(), status: "pending", createdAt: new Date().toISOString() }]);
  }
}

// ---------- Shops ----------

// One shop by id
export async function getShop(shopId: string) {
  return load<Shop[]>("shops", seedShops).find((s) => s.id === shopId);
}

// ---------- Orders ----------

// Checkout: check stock, reduce it, one order per shop
export async function placeOrders(buyerId: string, cart: CartItem[], details: Pick<Order, "pickupPoint" | "schedule" | "paymentMethod" | "proofOfPayment" | "notes">) {
  const products = load<Product[]>("products", seedProducts);
  const orders = load<Order[]>("orders", []);
  const byShop = new Map<string, Order["items"]>(); // shopId -> items

  // Check stock and group items by shop
  for (const item of cart) {
    const p = products.find((x) => x.id === item.productId);
    if (!p || p.stock < item.quantity) throw new Error(`Not enough stock for ${p?.name ?? "an item"}`);
    p.stock -= item.quantity;
    const items = byShop.get(p.shopId) ?? [];
    items.push({ productId: p.id, name: p.name, price: p.price, quantity: item.quantity, variant: item.variant });
    byShop.set(p.shopId, items);
  }

  // One "Pending" order per shop
  const created: Order[] = [...byShop].map(([shopId, items]) => ({
    id: id(), buyerId, shopId, items,
    total: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    status: "Pending", createdAt: new Date().toISOString(), ...details,
  }));

  save("products", products);
  save("orders", [...orders, ...created]);
  return created;
}

// Buyer's orders
export async function getOrdersForBuyer(buyerId: string) {
  return load<Order[]>("orders", []).filter((o) => o.buyerId === buyerId);
}

// Shop's orders
export async function getOrdersForShop(shopId: string) {
  return load<Order[]>("orders", []).filter((o) => o.shopId === shopId);
}

// Change an order's status
export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  save("orders", load<Order[]>("orders", []).map((o) => (o.id === orderId ? { ...o, status } : o)));
}

// ---------- Users ----------

// All accounts
export async function getUsers() {
  return load<User[]>("users", seedUsers);
}

// ---------- Announcements ----------

// Home page announcements
export async function getAnnouncements() {
  return load<Announcement[]>("announcements", seedAnnouncements);
}