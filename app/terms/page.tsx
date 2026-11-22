// Terms of use. Prototype wording: have your adviser review it before real use.
import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

// Browser tab title
export const metadata: Metadata = { title: "Terms of use" };

// The Terms page (/terms); each <section> is one heading + its text
export default function TermsPage() {
  return (
    <InfoPage title="Terms of use" intro="Last updated November 2026. By using KampusMart you agree to these terms.">
      <section>
        <h2>About the service</h2>
        <p>
          KampusMart connects student sellers with buyers at PUP and other schools. We are a listing platform:
          sales happen directly between the buyer and the seller. KampusMart is a student project and is not
          an official website of the Polytechnic University of the Philippines.
        </p>
      </section>
      <section>
        <h2>Accounts</h2>
        <ul>
          <li>Give accurate information and keep your login to yourself.</li>
          <li>Sellers must be currently enrolled students and pass verification.</li>
          <li>We may suspend accounts that break these terms.</li>
        </ul>
      </section>
      <section>
        <h2>Selling rules</h2>
        <ul>
          <li>Describe products honestly, with real photos and correct prices and stock.</li>
          <li>Food must be prepared safely and labeled with any common allergens.</li>
          <li>Not allowed: alcohol, tobacco and vapes, weapons, counterfeit goods, academic dishonesty services (such as doing someone&apos;s exams or graded work), and anything illegal or against university rules.</li>
          <li>Listings are reviewed and can be removed by administrators.</li>
        </ul>
      </section>
      <section>
        <h2>Orders, payment and pickup</h2>
        <ul>
          <li>Payment is made directly to the seller, in cash or through GCash or Maya.</li>
          <li>Buyers and sellers agree on the pickup point and schedule shown at checkout.</li>
          <li>Please show up for pickups. Repeated no-shows may lead to a suspended account.</li>
          <li>Refunds and exchanges are settled between the buyer and the seller.</li>
          <li>Administrators may cancel orders for listings that break these rules. If you already paid, the seller must refund you.</li>
        </ul>
      </section>
      <section>
        <h2>Reports and safety</h2>
        <p>
          If something goes wrong, report the shop or product. Meet in public, well-lit places, like a school entrance or a busy station.
          KampusMart is not responsible for the quality of products or for disputes, but we will review every report.
        </p>
      </section>
      <section>
        <h2>Changes</h2>
        <p>We may update these terms. If we make big changes, we will post an announcement on the home page.</p>
      </section>
    </InfoPage>
  );
}
