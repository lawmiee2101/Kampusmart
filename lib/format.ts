// Turns a saved schedule like "2026-11-17T10:30" into "Tue, Nov 17, 10:30 AM".
export function formatSchedule(value: string) {
  if (!value) return "Not set";
  // Not a real date? Show it as typed
  const d = new Date(value);
  return isNaN(d.getTime())
    ? value
    : d.toLocaleString("en-PH", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

// Cleans up a Facebook link a seller typed: adds https:// if missing.
// Returns "" for an empty box, or null if it isn't a facebook.com / fb.com / m.me link.
export function normalizeFacebookUrl(input: string) {
  let url = input.trim();
  if (!url) return "";
  // Sellers often paste "facebook.com/myshop" without https://, so we add it
  if (!/^https?:\/\//i.test(url)) url = "https://" + url;
  try {
    // Get just the website part, e.g. "facebook.com"
    const host = new URL(url).hostname.replace(/^(www|m|web)\./, "");
    return ["facebook.com", "fb.com", "m.me"].includes(host) ? url : null;
  } catch {
    return null;
  }
}

// Services (tutoring, layouts, commissions) use the same fields as products, worded differently:
// stock = open slots (sessions or jobs the seller can take), options = subjects or packages,
// "Sold out" = "Fully booked". These helpers keep that wording the same on every page.
export function isService(category: string) {
  return category === "Services";
}

// Short stock words, e.g. "Sold out" / "Fully booked", "3 left" / "3 slots left"
export function stockText(category: string, stock: number) {
  const service = isService(category);
  if (stock === 0) return service ? "Fully booked" : "Sold out";
  if (service) return `${stock} ${stock === 1 ? "slot" : "slots"} left`;
  return `${stock} left`;
}
