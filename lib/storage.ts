
// Read saved data. If nothing is saved yet, use the starter (seed) data instead.
export function load<T>(key: string, fallback: T): T {
  // Next.js also runs code on the server, where localStorage doesn't exist.
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(`km:${key}`);
    return raw ? (JSON.parse(raw) as T) : fallback; // text -> real data
  } catch {
    return fallback;
  }
}

// Save data. localStorage only stores text, so we convert it with JSON.stringify.
// "km:" in front keeps KampusMart's data separate from other sites on localhost.
export function save<T>(key: string, value: T): boolean {
  try {
    localStorage.setItem(`km:${key}`, JSON.stringify(value));
    // Let open components (like the navbar badges) know the data changed
    window.dispatchEvent(new CustomEvent("km:data", { detail: key }));
    return true;
  } catch {
    // Storage is full or blocked (e.g. some private browsing modes)
    return false;
  }
}

// Delete everything KampusMart saved, so the site goes back to the starter data.
// Used by the "Reset demo data" button before presentations.
export function resetDemoData() {
  // Only remove keys that start with "km:" so other sites' saved data on localhost is left alone
  Object.keys(localStorage)
    .filter((k) => k.startsWith("km:"))
    .forEach((k) => localStorage.removeItem(k));
}