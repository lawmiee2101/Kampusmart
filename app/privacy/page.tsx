// Privacy policy. Prototype wording: have your adviser review it before real use.
import type { Metadata } from "next";
import { InfoPage } from "@/components/info-page";

// Browser tab title
export const metadata: Metadata = { title: "Privacy policy" };

// The Privacy page (/privacy); each <section> is one heading + its text
export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy policy" intro="Last updated November 2026. How KampusMart collects, uses and protects your information.">
      <section>
        <h2>Our commitment</h2>
        <p>
          KampusMart respects your privacy and aims to follow the Data Privacy Act of 2012 (Republic Act No. 10173).
          We only collect what we need to run the marketplace.
        </p>
      </section>
      <section>
        <h2>What we collect</h2>
        <ul>
          <li>Account details: name, email address and contact number.</li>
          <li>For sellers: student number, course and a photo of your student ID for verification.</li>
          <li>Order details: items, pickup point, schedule, payment method and proof-of-payment screenshots.</li>
          <li>Your cart and wishlist.</li>
        </ul>
      </section>
      <section>
        <h2>How we use it</h2>
        <ul>
          <li>To create your account and let you log in.</li>
          <li>To verify that sellers are current students.</li>
          <li>To pass your order and contact number to the seller so they can arrange the pickup.</li>
          <li>To keep the marketplace safe and handle reports.</li>
        </ul>
        <p>We do not sell your information or use it for advertising.</p>
      </section>
      <section>
        <h2>Who can see it</h2>
        <p>
          Sellers see the details of orders placed with their shop. Administrators see seller applications,
          listings and reports. Shop names, descriptions, contact numbers and pickup points are public.
        </p>
      </section>
      <section>
        <h2>Where it is stored</h2>
        <p>
          Your account, shop, product, order and report details are stored in KampusMart&apos;s online database,
          hosted by Supabase. Photos you upload (product photos, shop logos, payment QR codes, proof of payment and
          student ID photos) are stored there too. Student ID photos can only be seen by administrators.
          Your cart and wishlist are saved only in your own browser, so clearing your browser data removes them.
        </p>
      </section>
      <section>
        <h2>Your rights</h2>
        <p>
          You can change your name, mobile number, student number and course yourself on the My account page.
          To get a copy of your information, have it corrected or deleted, or withdraw your consent, email the
          KampusMart team at{" "}
          <a href="mailto:kampusmartstamesa@gmail.com" className="font-medium text-primary underline underline-offset-4">kampusmartstamesa@gmail.com</a>.
          Deleting your account also deletes your shop and listings, but orders you were part of may be kept as a record for the other person.
        </p>
      </section>
    </InfoPage>
  );
}
