// All data reads and saves go through here.
// Switches between Supabase ("supabase") and seed.ts/localStorage ("local") via NEXT_PUBLIC_DATA_MODE.

import { load, save } from "./storage";
import { supabase, isLocalMode } from "./supabase";
import { seedProducts, seedShops, seedUsers, seedAnnouncements, seedOrders, seedReports } from "@/data/seed";
import type { Product, Shop, Order, OrderStatus, User, CartItem, Announcement, Report } from "./types";

// Short random ID for new items
const id = () => Math.random().toString(36).slice(2, 10); // works on http:// addresses too (randomUUID needs https or localhost)

// Login section: real Google sign-in in online (Supabase) mode

// Opens Google's login page. After the person picks an account, Google sends them back to /auth/callback,
// which logs them in or sends first-timers to Sign up. (Offline mode has no real Google login.)
export async function signInWithGoogle() {
  if (isLocalMode) return null;
  // The address Google should return to, e.g. https://kampusmart.../auth/callback
  const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined;
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo },
  });
  if (error) throw new Error(error.message);
  return data;
}

// Ends the Supabase login session (used by Log out)
export async function signOutUser() {
  if (isLocalMode) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw new Error(error.message);
}

// Finds the KampusMart profile for whoever is signed in with Google.
// Returns null if nobody is signed in, or if they signed in but haven't finished signing up yet.
export async function getCurrentProfile(): Promise<User | null> {
  if (isLocalMode) return null;
  const { data: authData } = await supabase.auth.getUser();
  const authUser = authData.user;
  if (!authUser) return null;

  // Look in the users table for the row tied to this Google login (or with the same email)
  const { data, error } = await supabase
    .from("users")
    .select(USER_COLUMNS)
    .or(`auth_id.eq.${authUser.id},email.eq.${authUser.email}`)
    .limit(1)
    .single();

  if (error || !data) return null;
  return mapUser(data);
}

// Row mappers section: turning database rows into app objects (snake_case -> camelCase)

// The users columns everyone may read. The student ID photo is left out on purpose:
// only admins can see it, through km_seller_applications() (see supabase/protect-id-photos.sql).
const USER_COLUMNS = "id,name,email,contact_number,role,seller_status,student_number,course,suspended";

// mapUser/mapShop/mapProduct/mapOrder/mapReport turn one database row into the shape the app uses.
// The database names columns like contact_number; the app uses contactNumber. "?? x" fills in x when a column is empty.
function mapUser(row: any): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    contactNumber: row.contact_number ?? "",
    role: row.role,
    sellerStatus: row.seller_status ?? "none",
    studentNumber: row.student_number ?? undefined,
    course: row.course ?? undefined,
    studentIdPhoto: row.student_id_photo ?? undefined,
    suspended: row.suspended ?? false,
  };
}

function mapShop(row: any): Shop {
  return {
    id: row.id,
    ownerId: row.owner_id,
    kind: row.kind ?? undefined,
    name: row.name,
    logo: row.logo ?? undefined,
    description: row.description ?? "",
    contactNumber: row.contact_number ?? "",
    category: row.category,
    pickupPoints: row.pickup_points ?? [],
    paymentQr: row.payment_qr ?? undefined,
  };
}

function mapProduct(row: any): Product {
  return {
    id: row.id,
    shopId: row.shop_id,
    name: row.name,
    photos: row.photos ?? [],
    description: row.description ?? "",
    // Supabase sends numbers in numeric columns as text, so Number() turns them back into numbers
    price: Number(row.price),
    stock: Number(row.stock),
    category: row.category,
    variants: row.variants ?? undefined,
    status: row.status,
    createdAt: row.created_at,
  };
}

function mapOrder(row: any): Order {
  return {
    id: row.id,
    buyerId: row.buyer_id,
    shopId: row.shop_id,
    items: row.items ?? [],
    total: Number(row.total),
    status: row.status,
    pickupPoint: row.pickup_point,
    schedule: row.schedule,
    paymentMethod: row.payment_method,
    proofOfPayment: row.proof_of_payment ?? undefined,
    notes: row.notes ?? undefined,
    createdAt: row.created_at,
  };
}

// Older reports kept the target in one "target" column; newer ones use target_type/target_id/target_name, so we handle both
function mapReport(row: any): Report {
  return {
    id: row.id,
    reporterId: row.reporter_id ?? "",
    target: row.target ?? {
      type: row.target_type ?? "product",
      id: row.target_id ?? "",
      name: row.target_name ?? "",
    },
    reason: row.reason,
    details: row.details ?? "",
    status: row.status,
    resolvedAt: row.resolved_at ?? undefined,
  } as Report;
}

// Products section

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
// Shops whose owner is suspended. Their products are hidden from buyers (and can't be ordered)
// until the admin lifts the suspension. The seller can still finish or decline orders they already have.
export async function getPausedShopIds(): Promise<string[]> {
  if (isLocalMode) {
    const suspended = new Set(loadUsers().filter((u) => u.suspended).map((u) => u.id));
    return loadShops().filter((s) => suspended.has(s.ownerId)).map((s) => s.id);
  }
  const { data: users } = await supabase.from("users").select("id").eq("suspended", true);
  const ownerIds = (users ?? []).map((u) => u.id as string);
  if (ownerIds.length === 0) return [];
  const { data: shops } = await supabase.from("shops").select("id").in("owner_id", ownerIds);
  return (shops ?? []).map((s) => s.id as string);
}

// Search key: lowercase letters and digits only, so spaces, dashes and capitals don't matter.
// "Tote Bag", "totebag", "tote-bag" and "  TOTE  bag " all become "totebag".
const searchKey = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

// includePaused = also show products of suspended sellers (only for the seller's own dashboard)
export async function getProducts(filter?: { q?: string; category?: string; min?: number; max?: number; shopId?: string; includePaused?: boolean }) {
  // What was typed, as a search key (only spaces or symbols = no search)
  const key = searchKey(filter?.q ?? "");
  // Products from suspended sellers' shops are left out for buyers
  const paused = filter?.includePaused ? [] : await getPausedShopIds();
  // Search: keep products whose name contains what was typed, ignoring capitals, spaces and dashes
  const matches = (p: Product) => !key || searchKey(p.name).includes(key);

  // Offline mode: filter the saved list in the browser, one filter at a time
  if (isLocalMode) {
    let list = loadProducts().filter((p) => p.status === "approved");
    if (filter?.category) list = list.filter((p) => p.category === filter.category);
    if (filter?.shopId) list = list.filter((p) => p.shopId === filter.shopId);
    if (filter?.min != null) list = list.filter((p) => p.price >= filter.min!);
    if (filter?.max != null) list = list.filter((p) => p.price <= filter.max!);
    return list.filter((p) => matches(p) && !paused.includes(p.shopId));
  }

  // Online mode: the database applies the category, seller and price filters, so it only sends back
  // those rows (gte = at least, lte = at most). The name search then runs on that list the same way
  // as offline, so "totebag" still finds "Tote Bag" (a database "contains" search can't ignore spaces).
  let query = supabase.from("products").select("*").eq("status", "approved");
  if (filter?.category) query = query.eq("category", filter.category);
  if (filter?.shopId) query = query.eq("shop_id", filter.shopId);
  if (filter?.min != null) query = query.gte("price", filter.min);
  if (filter?.max != null) query = query.lte("price", filter.max);

  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapProduct).filter((p) => matches(p) && !paused.includes(p.shopId));
}

// One product by id
export async function getProduct(productId: string) {
  if (isLocalMode) {
    return loadProducts().find((p) => p.id === productId);
  }
  const { data, error } = await supabase.from("products").select("*").eq("id", productId).single();
  if (error) return undefined;
  return mapProduct(data);
}

// Seller adds (as pending) or edits a product
export async function saveProduct(p: Omit<Product, "id" | "createdAt" | "status"> & { id?: string }) {
  if (isLocalMode) {
    const all = loadProducts();
    // Has an id -> update that product. No id -> add a new one that waits for admin approval ("pending")
    const next = p.id
      ? all.map((x) => (x.id === p.id ? { ...x, ...p } : x))
      : [...all, { ...p, id: id(), status: "pending" as const, createdAt: new Date().toISOString() }];
    // The demo keeps everything in the browser, which only holds a few MB of photos
    if (!save("products", next)) throw new Error("The browser's storage is full. Use fewer or smaller photos, or ask the admin to reset the demo data.");
    return;
  }

  // Online mode, editing: update the existing row (its status is left as it is)
  if (p.id) {
    const { error } = await supabase
      .from("products")
      .update({
        shop_id: p.shopId,
        name: p.name,
        photos: p.photos,
        description: p.description,
        price: p.price,
        stock: p.stock,
        category: p.category,
        variants: p.variants ?? null,
      })
      .eq("id", p.id);
    if (error) throw new Error(error.message);
  // Online mode, new product: insert a row that starts as "pending"
  } else {
    const { error } = await supabase.from("products").insert({
      id: id(),
      shop_id: p.shopId,
      name: p.name,
      photos: p.photos,
      description: p.description,
      price: p.price,
      stock: p.stock,
      category: p.category,
      variants: p.variants ?? null,
      status: "pending",
      created_at: new Date().toISOString(),
    });
    if (error) throw new Error(error.message);
  }
}

// Shops section

// Shops saved before logos were added get their logo from the seed data.
// Shops saved before some demo shops became individual sellers also pick up those changes.
function loadShops() {
  // Start from the saved shops (or the seed shops on first visit) and patch older saved copies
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
  if (isLocalMode) {
    return loadShops().find((s) => s.id === shopId);
  }
  const { data, error } = await supabase.from("shops").select("*").eq("id", shopId).single();
  if (error) return undefined;
  return mapShop(data);
}

// Orders section

// Checkout: check stock, reduce it, one order per shop
export async function placeOrders(buyerId: string, cart: CartItem[], details: Pick<Order, "pickupPoint" | "schedule" | "paymentMethod" | "proofOfPayment" | "notes">) {
  if (isLocalMode) {
    const products = loadProducts();
    const orders = load<Order[]>("orders", seedOrders);
    const byShop = new Map<string, Order["items"]>(); // shopId -> items
    const myShopIds = loadShops().filter((s) => s.ownerId === buyerId).map((s) => s.id);
    const paused = await getPausedShopIds();

    // Check stock and group items by shop
    for (const item of cart) {
      const p = products.find((x) => x.id === item.productId);
      // Removed by the seller (or not approved): it can't be ordered, even if it's still in someone's cart
      if (p && p.status !== "approved") throw new Error(`${p.name} is no longer available. Remove it from your cart.`);
      // The seller is suspended: their shop is paused, so nothing from it can be ordered
      if (p && paused.includes(p.shopId)) throw new Error(`${p.name}'s shop is paused right now. Remove it from your cart.`);
      if (!p || p.stock < item.quantity) throw new Error(`Not enough stock for ${p?.name ?? "an item"}. Someone may have just bought it. Check your cart.`);
      if (myShopIds.includes(p.shopId)) throw new Error("You can't order from your own shop.");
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

  // Online mode: load every product in the cart in one query
  const productIds = cart.map((c) => c.productId);
  const paused = await getPausedShopIds();
  const { data: dbProducts, error: prodErr } = await supabase.from("products").select("*").in("id", productIds);
  if (prodErr) throw new Error(prodErr.message);

  // Check each item's stock and group the items by shop (one order per shop)
  const byShop = new Map<string, Order["items"]>();
  for (const item of cart) {
    const p = dbProducts?.find((x) => x.id === item.productId);
    // Removed by the seller (or not approved): it can't be ordered (km_take_stock refuses it too)
    if (p && p.status !== "approved") throw new Error(`${p.name} is no longer available. Remove it from your cart.`);
    // The seller is suspended: their shop is paused, so nothing from it can be ordered
    if (p && paused.includes(p.shop_id)) throw new Error(`${p.name}'s shop is paused right now. Remove it from your cart.`);
    if (!p || Number(p.stock) < item.quantity) {
      throw new Error(`Not enough stock for ${p?.name ?? "an item"}. Someone may have just bought it. Check your cart.`);
    }
    // Lower the stock through a database function (buyers can't edit products directly)
    const { data: took, error: stockErr } = await supabase.rpc("km_take_stock", {
      p_product_id: p.id,
      p_qty: item.quantity,
    });
    if (stockErr) throw new Error(stockErr.message);
    if (!took) throw new Error(`Not enough stock for ${p.name}. Someone may have just bought it. Check your cart.`);

    // Add this item to its shop's list
    const items = byShop.get(p.shop_id) ?? [];
    items.push({ productId: p.id, name: p.name, price: Number(p.price), quantity: item.quantity, variant: item.variant });
    byShop.set(p.shop_id, items);
  }

  // Turn each shop's list into an order row: total = price x quantity for every item, added up
  const createdRows = [...byShop].map(([shopId, items]) => ({
    id: id(),
    buyer_id: buyerId,
    shop_id: shopId,
    items,
    total: items.reduce((sum, i) => sum + i.price * i.quantity, 0),
    status: "Pending" as OrderStatus,
    pickup_point: details.pickupPoint,
    schedule: details.schedule,
    payment_method: details.paymentMethod,
    proof_of_payment: details.proofOfPayment ?? null,
    notes: details.notes ?? null,
    created_at: new Date().toISOString(),
  }));

  // Save all the orders at once and return them (select("*") asks Supabase to send the saved rows back)
  const { data: inserted, error: orderErr } = await supabase.from("orders").insert(createdRows).select("*");
  if (orderErr) throw new Error(orderErr.message);
  return (inserted ?? []).map(mapOrder);
}

// Buyer's orders
export async function getOrdersForBuyer(buyerId: string) {
  if (isLocalMode) {
    return load<Order[]>("orders", seedOrders).filter((o) => o.buyerId === buyerId);
  }
  const { data, error } = await supabase.from("orders").select("*").eq("buyer_id", buyerId);
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapOrder);
}

// Shop's orders
export async function getOrdersForShop(shopId: string) {
  if (isLocalMode) {
    return load<Order[]>("orders", seedOrders).filter((o) => o.shopId === shopId);
  }
  const { data, error } = await supabase.from("orders").select("*").eq("shop_id", shopId);
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapOrder);
}

// Change an order's status
// Cancelling an order puts its items back in stock.
export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  if (isLocalMode) {
    const orders = load<Order[]>("orders", seedOrders);
    // Find the order being changed
    const order = orders.find((o) => o.id === orderId);
    if (order && status === "Cancelled" && order.status !== "Cancelled") {
      const products = loadProducts();
      // Put each item's quantity back into that product's stock
      for (const item of order.items) {
        const p = products.find((x) => x.id === item.productId);
        if (p) p.stock += item.quantity;
      }
      save("products", products);
    }
    // Save the new status
    save("orders", orders.map((o) => (o.id === orderId ? { ...o, status } : o)));
    return;
  }

  // Cancelling goes through a database function that also puts the stock back
  if (status === "Cancelled") {
    const { error } = await supabase.rpc("km_cancel_order", { p_order_id: orderId });
    if (error) throw new Error(error.message);
    return;
  }

  // Any other status (Confirmed, Ready for Pickup, Completed): just update the order
  const { error } = await supabase.from("orders").update({ status }).eq("id", orderId);
  if (error) throw new Error(error.message);
}

// Users section

// All accounts
export async function getUsers() {
  if (isLocalMode) return loadUsers();
  const { data, error } = await supabase.from("users").select(USER_COLUMNS);
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapUser);
}

// Seller applications waiting for a decision, with their student ID photos (admins only).
// In Supabase mode the photo can only be read through this database function.
export async function getSellerApplications() {
  if (isLocalMode) return loadUsers().filter((u) => u.sellerStatus === "pending");
  const { data, error } = await supabase.rpc("km_seller_applications");
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapUser);
}

// The admin suspends an account (or lifts the suspension).
// Suspended people can still log in and browse, but can't add or edit listings,
// place orders, or apply to sell. The database enforces this too (see supabase/suspend-accounts.sql).
export async function setUserSuspended(userId: string, suspended: boolean) {
  if (isLocalMode) {
    save("users", loadUsers().map((u) => (u.id === userId ? { ...u, suspended } : u)));
    return;
  }
  const { error } = await supabase.from("users").update({ suspended }).eq("id", userId);
  if (error) throw new Error(error.message);
}

// Announcements section

// Home page announcements
export async function getAnnouncements() {
  if (isLocalMode) return load<Announcement[]>("announcements", seedAnnouncements);
  const { data, error } = await supabase.from("announcements").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  // Turn created_at into createdAt for the app
  return (data ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    body: a.body,
    createdAt: a.created_at,
  }));
}

// Find the shop owned by the logged-in seller, so seller pages know whose data to show.
export async function getShopByOwner(ownerId: string) {
  if (isLocalMode) {
    return loadShops().find((s) => s.ownerId === ownerId);
  }
  const { data, error } = await supabase.from("shops").select("*").eq("owner_id", ownerId).limit(1).single();
  if (error) return undefined;
  return mapShop(data);
}

// A buyer applies to become a seller: mark them "pending" and save their student ID photo.
export async function applyAsSeller(userId: string, studentIdPhoto: string, details?: Partial<Pick<User, "studentNumber" | "course" | "contactNumber">>) {
  if (isLocalMode) {
    const users = load<User[]>("users", seedUsers);
    save("users", users.map((u) => (u.id === userId ? { ...u, ...details, sellerStatus: "pending", studentIdPhoto } : u)));
    return;
  }

  // Online mode: save the mobile number, student number, course and ID photo, and mark the application as pending
  const { error } = await supabase
    .from("users")
    .update({
      ...(details?.contactNumber ? { contact_number: details.contactNumber } : {}),
      student_number: details?.studentNumber ?? null,
      course: details?.course ?? null,
      seller_status: "pending",
      student_id_photo: studentIdPhoto,
    })
    .eq("id", userId);
  if (error) throw new Error(error.message);
}

// The admin approves or rejects a seller application.
// Approving turns the user into a seller and creates an empty starter shop for them.
export async function setSellerStatus(userId: string, status: "approved" | "rejected") {
  if (isLocalMode) {
    // Offline mode: update the user's status, and make them a seller if approved
    const users = load<User[]>("users", seedUsers);
    save("users", users.map((u) =>
      u.id === userId ? { ...u, sellerStatus: status, role: status === "approved" ? "seller" : u.role } : u
    ));
    if (status === "approved") {
      // Give the new seller an empty starter shop
      const shops = load<Shop[]>("shops", seedShops);
      const user = users.find((u) => u.id === userId)!;
      // New shops start as a "personal" shop with the seller's own name; they can rename it later
      save("shops", [...shops, {
        id: id(), ownerId: userId, kind: "personal", name: user.name, description: "", contactNumber: user.contactNumber,
        category: "Food", pickupPoints: ["PUP Lagoon"],
      }]);
    }
    return;
  }

  // Online mode: update the user and get their saved row back (we need their name and number for the shop)
  const { data: userRow, error: userErr } = await supabase
    .from("users")
    .update({
      seller_status: status,
      ...(status === "approved" ? { role: "seller" } : {}),
    })
    .eq("id", userId)
    .select(USER_COLUMNS)
    .single();
  if (userErr) throw new Error(userErr.message);

  // Approved: create their starter shop
  if (status === "approved" && userRow) {
    const { error: shopErr } = await supabase.from("shops").insert({
      id: id(),
      owner_id: userId,
      kind: "personal",
      name: userRow.name,
      description: "",
      contact_number: userRow.contact_number ?? "",
      category: "Food",
      pickup_points: ["PUP Lagoon"],
    });
    if (shopErr) throw new Error(shopErr.message);
  }
}

// Removes a whole shop: its finished orders, its products and the shop itself.
// Used by admins (any shop) and by sellers closing their own shop.
// The owner goes back to being a buyer. Refused while the shop has unfinished orders.
export async function removeShop(shopId: string) {
  // Orders in these stages still need the seller, so the shop can't be removed yet
  const unfinished: OrderStatus[] = ["Pending", "Confirmed", "Ready for Pickup"];
  if (isLocalMode) {
    const shops = load<Shop[]>("shops", seedShops);
    const shop = shops.find((s) => s.id === shopId);
    if (!shop) throw new Error("Shop not found");
    const orders = load<Order[]>("orders", seedOrders);
    if (orders.some((o) => o.shopId === shopId && unfinished.includes(o.status))) {
      throw new Error("This shop still has unfinished orders. Complete or cancel them first.");
    }
    // Delete the shop's orders, then its products, then the shop
    save("orders", orders.filter((o) => o.shopId !== shopId));
    save("products", loadProducts().filter((p) => p.shopId !== shopId));
    save("shops", shops.filter((s) => s.id !== shopId));
    // The owner is no longer a seller
    const users = load<User[]>("users", seedUsers);
    save("users", users.map((u) => (u.id === shop.ownerId && u.role === "seller" ? { ...u, role: "buyer" as const, sellerStatus: "none" as const } : u)));
    // If the seller closed their own shop, update their login too
    const session = load<User | null>("session", null);
    if (session?.id === shop.ownerId && session.role === "seller") save("session", { ...session, role: "buyer", sellerStatus: "none" });
    return;
  }

  // Done by a database function so every step happens together (see supabase/remove-shop.sql)
  const { error } = await supabase.rpc("km_remove_shop", { p_shop_id: shopId });
  if (error) throw new Error(error.message);
}

// The admin approves or removes a product listing.
// Only "approved" products appear in the catalog.
export async function setProductStatus(productId: string, status: Product["status"]) {
  if (isLocalMode) {
    save("products", loadProducts().map((p) => (p.id === productId ? { ...p, status } : p)));
    return;
  }
  const { error } = await supabase.from("products").update({ status }).eq("id", productId);
  if (error) throw new Error(error.message);
}

// Every product, including pending and removed ones (for the admin's listings page).
export async function getAllProducts() {
  if (isLocalMode) return loadProducts();
  const { data, error } = await supabase.from("products").select("*");
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapProduct);
}

// All shops
export async function getShops() {
  if (isLocalMode) return loadShops();
  const { data, error } = await supabase.from("shops").select("*");
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapShop);
}

// Sign up: create a new buyer account. Returns null if the email is already used.
// In Supabase mode, authId is the signed-in Google account's id: the new profile is tied to that login,
// and the database checks that the email matches the Google account (supabase/security-hardening.sql).
export async function createUser(details: Pick<User, "name" | "email" | "contactNumber" | "studentNumber" | "course">, authId?: string) {
  if (isLocalMode) {
    // Offline mode: refuse if the email is taken, otherwise save the new buyer
    const users = load<User[]>("users", seedUsers);
    if (users.some((u) => u.email === details.email)) return null;
    const user: User = { ...details, id: id(), role: "buyer", sellerStatus: "none" };
    save("users", [...users, user]);
    return user;
  }

  // Online mode: refuse if another account already uses this email
  const { data: existing } = await supabase.from("users").select("id").eq("email", details.email).limit(1);
  if (existing && existing.length > 0) return null;

  // The new row; auth_id links it to their Google login so only they can sign in as this account
  const newRow = {
    id: id(),
    auth_id: authId ?? null,
    name: details.name,
    email: details.email,
    contact_number: details.contactNumber,
    student_number: details.studentNumber ?? null,
    course: details.course ?? null,
    role: "buyer",
    seller_status: "none",
  };
  const { data, error } = await supabase.from("users").insert(newRow).select(USER_COLUMNS).single();
  if (error) throw new Error(error.message);
  return mapUser(data);
}

// Seller tools section

// Seller edits their shop profile (name, logo, description, category, pickup points, QR code).
export async function saveShop(shop: Shop) {
  if (isLocalMode) {
    save("shops", loadShops().map((s) => (s.id === shop.id ? shop : s)));
    return;
  }
  // Online mode: update the shop row (empty optional fields are saved as null)
  const { error } = await supabase
    .from("shops")
    .update({
      name: shop.name,
      kind: shop.kind ?? null,
      logo: shop.logo ?? null,
      description: shop.description,
      contact_number: shop.contactNumber,
      category: shop.category,
      pickup_points: shop.pickupPoints,
      payment_qr: shop.paymentQr ?? null,
    })
    .eq("id", shop.id);
  if (error) throw new Error(error.message);
}

// Seller removes one of their products. It's marked "removed" so old orders still make sense.
export async function removeProduct(productId: string) {
  if (isLocalMode) {
    save("products", loadProducts().map((p) => (p.id === productId ? { ...p, status: "removed" as const } : p)));
    return;
  }
  await setProductStatus(productId, "removed");
}

// A seller's products in every status (pending, approved, removed), for their dashboard.
export async function getProductsForShop(shopId: string) {
  if (isLocalMode) return loadProducts().filter((p) => p.shopId === shopId);
  const { data, error } = await supabase.from("products").select("*").eq("shop_id", shopId);
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapProduct);
}

// Admin tools section

// Every order on the site, newest first.
export async function getAllOrders() {
  if (isLocalMode) {
    return load<Order[]>("orders", seedOrders).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
  const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapOrder);
}

// Post or delete an announcement on the home page.
export async function addAnnouncement(title: string, body: string) {
  if (isLocalMode) {
    const list = load<Announcement[]>("announcements", seedAnnouncements);
    // New announcements go first so the newest shows on top; the date is saved as YYYY-MM-DD
    save("announcements", [{ id: id(), title, body, createdAt: new Date().toISOString().slice(0, 10) }, ...list]);
    return;
  }
  const { error } = await supabase.from("announcements").insert({
    id: id(),
    title,
    body,
    created_at: new Date().toISOString().slice(0, 10),
  });
  if (error) throw new Error(error.message);
}

// Admin deletes an announcement
export async function deleteAnnouncement(announcementId: string) {
  if (isLocalMode) {
    save("announcements", load<Announcement[]>("announcements", seedAnnouncements).filter((a) => a.id !== announcementId));
    return;
  }
  const { error } = await supabase.from("announcements").delete().eq("id", announcementId);
  if (error) throw new Error(error.message);
}

// Reports section

// A buyer reports a shop or product, or a seller reports a buyer.
export async function addReport(report: Omit<Report, "id" | "status">) {
  if (isLocalMode) {
    save("reports", [...load<Report[]>("reports", seedReports), { ...report, id: id(), status: "open" as const }]);
    return;
  }
  // Accepts both shapes of report (target object, or separate targetType/targetId/targetName fields)
  const r = report as any;
  const targetObj = r.target ?? { type: r.targetType, id: r.targetId, name: r.targetName };
  const { error } = await supabase.from("reports").insert({
    id: id(),
    reporter_id: r.reporterId ?? null,
    target_type: targetObj?.type ?? r.targetType ?? "product",
    target_id: targetObj?.id ?? r.targetId ?? "",
    target_name: targetObj?.name ?? r.targetName ?? null,
    reason: r.reason,
    details: r.details ?? "",
    status: "open",
  });
  if (error) throw new Error(error.message);
}

// All reports, for the admin's Reports page
export async function getReports() {
  if (isLocalMode) return load<Report[]>("reports", seedReports);
  const { data, error } = await supabase.from("reports").select("*");
  if (error) throw new Error(error.message);
  return (data ?? []).map(mapReport);
}

// Admin marks a report as handled
export async function resolveReport(reportId: string) {
  if (isLocalMode) {
    // Remember when it was resolved; resolved reports drop off the dashboard after 30 days
    const resolvedAt = new Date().toISOString();
    save("reports", load<Report[]>("reports", seedReports).map((r) => (r.id === reportId ? { ...r, status: "resolved" as const, resolvedAt } : r)));
    return;
  }
  const { error } = await supabase.from("reports").update({ status: "resolved", resolved_at: new Date().toISOString() }).eq("id", reportId);
  if (error) throw new Error(error.message);
}

// Account section

// A user edits their own details. Returns the updated user (or null if the email is taken).
export async function updateUser(userId: string, patch: Pick<User, "name" | "email" | "contactNumber" | "studentNumber" | "course">) {
  if (isLocalMode) {
    // Offline mode: refuse if another account already uses the new email, otherwise save the changes
    const users = loadUsers();
    if (users.some((u) => u.id !== userId && u.email === patch.email)) return null;
    const next = users.map((u) => (u.id === userId ? { ...u, ...patch } : u));
    save("users", next);
    return next.find((u) => u.id === userId) ?? null;
  }

  // Online mode: update the row and return the saved version
  const { data, error } = await supabase
    .from("users")
    .update({
      name: patch.name,
      email: patch.email,
      contact_number: patch.contactNumber,
      student_number: patch.studentNumber ?? null,
      course: patch.course ?? null,
    })
    .eq("id", userId)
    .select(USER_COLUMNS)
    .single();
  if (error) throw new Error(error.message);
  return data ? mapUser(data) : null;
}

// Read all accounts (starter users if nothing is saved yet)
function loadUsers() {
  return load<User[]>("users", seedUsers);
}