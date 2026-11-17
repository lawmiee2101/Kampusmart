// All data reads and saves go through here. A real backend only changes this file.

import { load, save } from "./storage";
import { seedProducts, seedShops, seedUsers, seedAnnouncements } from "@/data/seed";
import type { Product, Shop, Order, OrderStatus, User, CartItem, Announcement, Report } from "./types";

// Short random ID for new items
const id = () => Math.random().toString(36).slice(2, 10); // works on http:// addresses too (randomUUID needs https or localhost)

// ---------- Products ----------

// Old placeholder photos that were replaced with real ones. Products saved in a browser before the
// swap still point at the old file, so loadProducts() quietly updates them from the seed data.
const retiredPhotos = ["/images/cookies.jpg", "/images/ube-pandesal.jpg"];
function loadProducts() {
  return load<Product[]>("products", seedProducts).map((p) => {
    if (!p.photos.some((ph) => retiredPhotos.includes(ph))) return p;
    const fresh = seedProducts.find((x) => x.id === p.id);
    return fresh ? { ...p, photos: fresh.photos, name: fresh.name, description: fresh.description } : p;
  });
}

// Catalog: approved products, with search and filters
export async function getProducts(filter?: { q?: string; category?: string; min?: number; max?: number; shopId?: string }) {
  let list = loadProducts().filter((p) => p.status === "approved");
  if (filter?.q) list = list.filter((p) => p.name.toLowerCase().includes(filter.q!.toLowerCase()));
  if (filter?.category) list = list.filter((p) => p.category === filter.category);
  if (filter?.shopId) list = list.filter((p) => p.shopId === filter.shopId);
  if (filter?.min != null) list = list.filter((p) => p.price >= filter.min!);
  if (filter?.max != null) list = list.filter((p) => p.price <= filter.max!);
  return list;
}

// One product by id
export async function getProduct(productId: string) {
  return loadProducts().find((p) => p.id === productId);
}

// Seller adds (as pending) or edits a product
export async function saveProduct(p: Omit<Product, "id" | "createdAt" | "status"> & { id?: string }) {
  const all = loadProducts();
  const next = p.id
    ? all.map((x) => (x.id === p.id ? { ...x, ...p } : x))
    : [...all, { ...p, id: id(), status: "pending" as const, createdAt: new Date().toISOString() }];
  // The demo keeps everything in the browser, which only holds a few MB of photos
  if (!save("products", next)) throw new Error("The browser's storage is full. Use fewer or smaller photos, or ask the admin to reset the demo data.");
}

// ---------- Shops ----------

// Shops saved before logos were added get their logo from the seed data.
// Shops saved before some demo shops became individual sellers also pick up those changes.
function loadShops() {
  return load<Shop[]>("shops", seedShops).map((s) => {
    const seed = seedShops.find((x) => x.id === s.id);
    if (seed?.kind === "personal" && !s.kind) return { ...s, kind: seed.kind, name: seed.name, logo: seed.logo, description: seed.description };
    // Each demo shop now has its own sample QR instead of the shared one
    if (seed && s.paymentQr === "/images/qr-sample.png") s = { ...s, paymentQr: seed.paymentQr };
    return s.logo ? s : { ...s, logo: seed?.logo };
  });
}

// One shop by id
export async function getShop(shopId: string) {
  return loadShops().find((s) => s.id === shopId);
}

// ---------- Orders ----------

// Checkout: check stock, reduce it, one order per shop
export async function placeOrders(buyerId: string, cart: CartItem[], details: Pick<Order, "pickupPoint" | "schedule" | "paymentMethod" | "proofOfPayment" | "notes">) {
  const products = loadProducts();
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
// Cancelling an order puts its items back in stock.
export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  const orders = load<Order[]>("orders", []);
  // Find the order being changed
  const order = orders.find((o) => o.id === orderId);
  if (order && status === "Cancelled" && order.status !== "Cancelled") {
    const products = loadProducts();
    for (const item of order.items) {
      const p = products.find((x) => x.id === item.productId);
      if (p) p.stock += item.quantity;
    }
    save("products", products);
  }
  // Save the new status
  save("orders", orders.map((o) => (o.id === orderId ? { ...o, status } : o)));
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

// Find the shop owned by the logged-in seller, so seller pages know whose data to show.
export async function getShopByOwner(ownerId: string) {
  return loadShops().find((s) => s.ownerId === ownerId);
}

// A buyer applies to become a seller: mark them "pending" and save their student ID photo.
export async function applyAsSeller(userId: string, studentIdPhoto: string, details?: Pick<User, "studentNumber" | "course">) {
  const users = load<User[]>("users", seedUsers);
  save("users", users.map((u) => (u.id === userId ? { ...u, ...details, sellerStatus: "pending", studentIdPhoto } : u)));
}

// The admin approves or rejects a seller application.
// Approving turns the user into a seller and creates an empty starter shop for them.
export async function setSellerStatus(userId: string, status: "approved" | "rejected") {
  const users = load<User[]>("users", seedUsers);
  save("users", users.map((u) =>
    u.id === userId ? { ...u, sellerStatus: status, role: status === "approved" ? "seller" : u.role } : u
  ));
  if (status === "approved") {
    // Give the new seller an empty starter shop
    const shops = load<Shop[]>("shops", seedShops);
    const user = users.find((u) => u.id === userId)!;
    save("shops", [...shops, {
      id: id(), ownerId: userId, kind: "personal", name: user.name, description: "", contactNumber: user.contactNumber,
      category: "Food", pickupPoints: ["PUP Lagoon"],
    }]);
  }
}

// The admin approves or removes a product listing.
// Only "approved" products appear in the catalog.
export async function setProductStatus(productId: string, status: Product["status"]) {
  save("products", loadProducts().map((p) => (p.id === productId ? { ...p, status } : p)));
}

// Every product, including pending and removed ones (for the admin's listings page).
export async function getAllProducts() {
  return loadProducts();
}

// All shops
export async function getShops() {
  return loadShops();
}
// Sign up: create a new buyer account. Returns null if the email is already used.
export async function createUser(details: Pick<User, "name" | "email" | "contactNumber" | "studentNumber" | "course">) {
  const users = load<User[]>("users", seedUsers);
  if (users.some((u) => u.email === details.email)) return null;
  const user: User = { ...details, id: id(), role: "buyer", sellerStatus: "none" };
  save("users", [...users, user]);
  return user;
}

// ---------- Seller tools ----------

// Seller edits their shop profile (name, logo, description, category, pickup points, QR code).
export async function saveShop(shop: Shop) {
  save("shops", loadShops().map((s) => (s.id === shop.id ? shop : s)));
}

// Seller removes one of their products. It's marked "removed" so old orders still make sense.
export async function removeProduct(productId: string) {
  save("products", loadProducts().map((p) => (p.id === productId ? { ...p, status: "removed" as const } : p)));
}

// A seller's products in every status (pending, approved, removed), for their dashboard.
export async function getProductsForShop(shopId: string) {
  return loadProducts().filter((p) => p.shopId === shopId);
}

// ---------- Admin tools ----------

// Every order on the site, newest first.
export async function getAllOrders() {
  return load<Order[]>("orders", []).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// Post or delete an announcement on the home page.
export async function addAnnouncement(title: string, body: string) {
  const list = load<Announcement[]>("announcements", seedAnnouncements);
  save("announcements", [{ id: id(), title, body, createdAt: new Date().toISOString().slice(0, 10) }, ...list]);
}
// Admin deletes an announcement
export async function deleteAnnouncement(announcementId: string) {
  save("announcements", load<Announcement[]>("announcements", seedAnnouncements).filter((a) => a.id !== announcementId));
}

// ---------- Reports ----------

// A buyer reports a shop or product.
export async function addReport(report: Omit<Report, "id" | "status">) {
  save("reports", [...load<Report[]>("reports", []), { ...report, id: id(), status: "open" as const }]);
}
// All reports, for the admin's Reports page
export async function getReports() {
  return load<Report[]>("reports", []);
}
// Admin marks a report as handled
export async function resolveReport(reportId: string) {
  save("reports", load<Report[]>("reports", []).map((r) => (r.id === reportId ? { ...r, status: "resolved" as const } : r)));
}

// ---------- Account ----------

// A user edits their own details. Returns the updated user (or null if the email is taken).
export async function updateUser(userId: string, patch: Pick<User, "name" | "email" | "contactNumber" | "studentNumber" | "course">) {
  const users = loadUsers();
  if (users.some((u) => u.id !== userId && u.email === patch.email)) return null;
  const next = users.map((u) => (u.id === userId ? { ...u, ...patch } : u));
  save("users", next);
  return next.find((u) => u.id === userId) ?? null;
}
// Read all accounts (starter users if nothing is saved yet)
function loadUsers() {
  return load<User[]>("users", seedUsers);
}
