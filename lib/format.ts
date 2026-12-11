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

// "Did you mean ...?" for a search with no results. Finds the product word or phrase closest to what was
// typed, counting how many letters you'd have to add, remove or change (the "edit distance").
// e.g. "brwonies" -> "Brownies", "tutorng" -> "Tutoring", "tote bga" -> "Tote Bag". Returns null if nothing is close.
export function suggestSearch(typed: string, names: string[]): string | null {
  const query = typed.trim().replace(/\s+/g, " ").toLowerCase();
  if (query.length < 3) return null; // too short to guess from
  // How many letter changes still count as a typo: 1 for words up to 5 letters, 2 up to 8, then 3
  const allowed = query.length <= 5 ? 1 : query.length <= 8 ? 2 : 3;
  const size = query.split(" ").length; // compare against phrases with the same number of words

  let best: { text: string; dist: number } | null = null;
  for (const name of names) {
    // The product name's words, without brackets or punctuation ("Math Tutoring (1 hour)" -> Math, Tutoring, 1, hour)
    const words = name.replace(/[()[\],.:;!?"']/g, " ").split(/\s+/).filter(Boolean);
    // Phrases with the same number of words as what was typed, plus (for one typed word) two
    // neighbouring words written together, so "totebga" can still find "Tote Bag"
    const phrases: { text: string; compare: string }[] = [];
    for (let i = 0; i + size <= words.length; i++) {
      const text = words.slice(i, i + size).join(" ");
      phrases.push({ text, compare: text.toLowerCase() });
    }
    if (size === 1) {
      for (let i = 0; i + 2 <= words.length; i++) {
        const text = words.slice(i, i + 2).join(" ");
        phrases.push({ text, compare: text.toLowerCase().replace(" ", "") });
      }
    }
    for (const { text: phrase, compare: lower } of phrases) {
      // Whole phrase, or (for 4+ letters) just its start, so "brwon" can still find "Brownies"
      let dist = editDistance(query, lower);
      // Matching only the start of a longer word counts half a step more, so a whole-word match
      // wins a tie ("wven" -> "Woven", not the start of "Event")
      if (query.length >= 4 && lower.length > query.length) dist = Math.min(dist, editDistance(query, lower.slice(0, query.length)) + 0.5);
      // dist 0 = it already matches (the filters hid it), so there's nothing to correct
      if (dist === 0 || dist > allowed) continue;
      if (!best || dist < best.dist || (dist === best.dist && phrase.length < best.text.length)) best = { text: phrase, dist };
    }
  }
  return best?.text ?? null;
}

// Fewest single-letter changes to turn a into b: add, remove or change one letter, or swap two
// letters next to each other ("ttoe" -> "tote" is 1 change, since swapped letters are a common typo).
function editDistance(a: string, b: string) {
  // rows of answers for one and two letters less of a, built up one letter at a time
  let before: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const change = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
      let best = Math.min((prev.at(j) ?? 0) + 1, (row.at(j - 1) ?? 0) + 1, (prev.at(j - 1) ?? 0) + change);
      // Two neighbouring letters swapped
      if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
        best = Math.min(best, (before.at(j - 2) ?? 0) + 1);
      }
      row.push(best);
    }
    before = prev;
    prev = row;
  }
  return prev.at(b.length) ?? 0;
}
