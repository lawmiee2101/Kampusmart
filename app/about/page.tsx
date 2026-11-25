// About us: why KampusMart exists, how it works, and the team.
import type { Metadata } from "next";
import Link from "next/link";
import { InfoPage } from "@/components/info-page";
import { Button } from "@/components/ui/button";
import { ContactForm } from "@/components/contact-form";

// Browser tab title
export const metadata: Metadata = { title: "About & contact" };

// The four points under "What makes it different"
const values = [
  { title: "One place for student shops", body: "No more scrolling through scattered Facebook posts. Every student seller gets an organized shop page." },
  { title: "Verified sellers", body: "Sellers apply with their student ID and are approved by an admin before they can list products." },
  { title: "Meet up anywhere", body: "Pick up at your school, another campus, a station or any place you and the seller agree on. No shipping fees." },
  { title: "Built by students", body: "KampusMart is a student project made to support the small businesses our classmates run." },
];

// Team from the README
const team = ["Jehara Keisha U. Akim", "Lawrence M. Belocura", "Jacob Dylan S. Bumatay", "Paolo C. Cablao", "Dirk Benedict E. Santos"];

// The About page (/about), built with the shared InfoPage layout
export default function AboutPage() {
  return (
    <InfoPage title="Supporting the student hustle"
      intro="KampusMart is a marketplace for student-owned businesses. It started at PUP, but it's open to student sellers from any school. Buyers browse, order and meet the seller wherever works for both.">
      <section>
        <h2>Why we built it</h2>
        <p>
          Lots of Iskolars run small businesses between classes: baked goods, thrifted clothes, handmade crafts,
          tutoring and printing. Until now, buyers had to find them through group chats and scattered posts.
          We wanted one trustworthy place where sellers can show what they make and buyers can order in a few taps.
        </p>
      </section>

      <section>
        <h2>What makes it different</h2>
        {/* Title on the left, explanation on the right */}
        <dl className="border-t">
          {values.map(({ title, body }) => (
            // "reveal" fades each row in as you scroll to it (see globals.css)
            <div key={title} className="reveal grid gap-1 border-b py-5 sm:grid-cols-[14rem_1fr] sm:gap-8">
              <dt className="font-display text-lg font-semibold text-primary">{title}</dt>
              <dd className="text-muted-foreground">{body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <h2>The team</h2>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {/* One card per member, with their initials in a colored circle */}
          {team.map((name, i) => (
            <div key={name} className="reveal flex items-center gap-3 rounded-2xl border bg-card p-4">
              {/* Colors cycle maroon, marigold, lagoon; the initials are surname + first name, e.g. "BL" */}
              <span className={["bg-primary text-primary-foreground", "bg-accent text-accent-foreground", "bg-lagoon text-lagoon-foreground"][i % 3] + " grid size-11 shrink-0 place-items-center rounded-full font-display font-bold"}>
                {name.split(" ").at(-1)![0]}{name[0]}
              </span>
              <span className="font-medium">{name}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="contact">
        <h2>Contact us</h2>
        <p>Questions, partnership ideas or a problem with an order? Send us a message and we&apos;ll get back to you within two school days.</p>
        {/* Contact form (opens the visitor's email app) */}
        <ContactForm />
        <p className="text-sm">Email <a href="mailto:kampusmartstamesa@gmail.com" className="font-medium text-primary underline">kampusmartstamesa@gmail.com</a> · PUP Sta. Mesa, Manila</p>
      </section>

      {/* Buttons at the bottom of the page */}
      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg"><Link href="/products">Start shopping</Link></Button>
        <Button asChild size="lg" variant="outline"><Link href="/sell">Become a seller</Link></Button>
      </div>
    </InfoPage>
  );
}
