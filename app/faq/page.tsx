// FAQ: common questions from buyers and sellers.
import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

// Browser tab title
export const metadata: Metadata = { title: "FAQ" };

// Each item is [question, answer]
const buyerFaq = [
  ["Who can buy on KampusMart?", "Students, faculty and staff. Create an account, browse the shops and place an order."],
  ["How do I pay?", "Pay cash on pickup, or pay through GCash or Maya using the seller's QR code and upload a screenshot as proof of payment at checkout."],
  ["I have items from two shops. Do I pay once?", "No. Each shop is checked out and paid separately, because each one has its own meet-up spots and GCash or Maya QR. Use the Check out button on each shop in your cart."],
  ["Where do I get my order?", "Anywhere you and the seller agree on: your school, another campus, a station or a mall. Each shop suggests the spots it usually uses, and you can type your own at checkout."],
  ["How do I know my order is ready?", "Open My orders. The tracker moves from Pending to Confirmed to Ready for Pickup as the seller updates it."],
  ["Can I cancel an order?", "Yes, while it's still Pending: open My orders and tap Cancel order. After the seller confirms it, message them using the number on their shop page."],
];

// Same, for sellers
const sellerFaq = [
  ["Who can sell?", "Currently enrolled students. You apply with a photo of your student ID and an admin reviews it."],
  ["How long does approval take?", "Usually a few days. You'll see your seller dashboard once you're approved."],
  ["Do new products show up right away?", "New listings are checked by an admin first so the catalog stays trustworthy."],
  ["Does KampusMart take a cut?", "No. Payments go directly from the buyer to you."],
];

// Shows the questions; <details> opens and closes on click without any JavaScript
function List({ items }: { items: string[][] }) {
  return (
    <div className="flex flex-col gap-2">
      {/* One <details> box per question: the question is the <summary> you click, the answer shows when it opens */}
      {items.map(([q, a]) => (
        <details key={q} className="group rounded-xl border bg-card p-4 transition open:shadow-sm [&_summary::-webkit-details-marker]:hidden">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
            {q}
            {/* The + turns 45° into an x while the answer is open (group-open) */}
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-lg leading-none transition group-open:rotate-45">+</span>
          </summary>
          <p className="pt-3 text-sm">{a}</p>
        </details>
      ))}
    </div>
  );
}

// The FAQ page (/faq)
export default function FaqPage() {
  return (
    <InfoPage title="Frequently asked questions" intro="Quick answers about buying and selling on KampusMart.">
      <section id="buying"><h2>Buying</h2><List items={buyerFaq} /></section>
      <section id="selling"><h2>Selling</h2><List items={sellerFaq} /></section>
    </InfoPage>
  );
}
