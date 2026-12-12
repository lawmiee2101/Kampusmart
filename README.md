# KampusMart

A web-based marketplace for student-owned businesses at PUP and beyond.
Verified student sellers open shops; students, faculty and staff browse,
order, and pick up on campus.

## Objectives
- Give student sellers one organized place instead of scattered Facebook posts
- Let buyers compare products, order, and track pickups in one site
- Let administrators verify sellers and keep listings trustworthy

## Tech stack
- Next.js (App Router), React, TypeScript
- Tailwind CSS, shadcn/ui, lucide-react icons
- Supabase (database, Google sign-in, file storage, Row Level Security)
- Offline demo mode: seed data + localStorage (for presenting without Wi-Fi)

## Features
**Buyer:** sign up (buyer or seller) / log in, "Continue with Google" and
forgot-password screens (simulated in the prototype), browse and search by
keyword, category, seller and price range (two-handle slider), product and
shop pages, wishlist, cart with options (size, flavor) that can't go over the
seller's stock, a separate checkout and payment for each shop, with any
on-campus pickup point and schedule, cash or GCash/Maya with the seller's QR
code and proof-of-payment upload, order tracking, report a shop or product

**Seller:** apply with student number, course and student ID photo, edit the
shop profile (name, logo, description, category, pickup points, QR code),
add/edit/remove products with photos and options, adjust stock, accept,
prepare, complete or decline orders (declined items go back into stock),
report a buyer from any order (no-show, fake proof of payment, didn't pay,
rude or suspicious), sales summary, low-stock and new-order alerts. Services
(tutoring, layouts, commissions) are worded as bookings: open slots instead of
stock, "Book a slot" instead of "Add to cart", and "Fully booked" instead of
"Sold out"

**Admin:** overview with sales and order reports, approve or reject sellers,
approve or remove listings, monitor all orders (with each GCash/Maya proof of
payment), browse users and shops, suspend or unsuspend accounts (a suspended
seller's shop is paused: hidden from buyers, and they can only decline or
cancel orders they already have), handle reports on shops, products and
buyers (remove the product or suspend the buyer straight from the report),
post announcements, "Reset demo data"

**Sellers can be individuals** (their own name and photo) or **named shops** (shop name and logo).

**Site-wide:** light and dark mode, a first-visit loading screen, search in the navbar, order-update badges, responsive from 320px phones to desktops, page transitions,
scroll progress bar, toast notifications with a close button, About &
contact, FAQ, Terms of use and Privacy policy pages, custom 404 page.
Animations turn off for visitors who enable "reduce motion".

## Run it locally
1. Install Node.js 20 or later
2. `git clone <repo-url>` and `cd kampusmart`
3. `npm install`
4. Make the `.env.local` file (see below)
5. `npm run dev`
6. Open http://localhost:3000 (or the "Network" link to test on your phone
   while it's on the same Wi-Fi)

For presentations, run `npm run demo` instead. It builds the site once and
serves the fast production version, so pages switch almost instantly.

### `.env.local`
Make a file named exactly `.env.local` in the main `kampusmart` folder (next
to `package.json`) with these three lines. Get the URL and key from Paolo, or
from Supabase > Project Settings > API.

```
NEXT_PUBLIC_DATA_MODE=supabase
NEXT_PUBLIC_SUPABASE_URL=paste-the-project-url-here
NEXT_PUBLIC_SUPABASE_ANON_KEY=paste-the-publishable-key-here
```

- The site won't start without this file.
- The file is ignored by git, so it never gets uploaded. Each member makes
  their own.
- After changing it, stop the site (Ctrl + C) and run `npm run dev` again.
- Never put the `service_role` key, the database password or the Google
  Client Secret in this file or in the repo.

### Two modes
| `NEXT_PUBLIC_DATA_MODE` | Data | Log in with | Needs internet |
|---|---|---|---|
| `supabase` | Real shared database | **Continue with Google** | Yes |
| `local` | Seed data saved in your browser | Demo buttons (Student / Seller / Admin) | No |

- Use `supabase` normally. Use `local` when presenting at school without Wi-Fi.
- In `supabase` mode, the demo buttons only log you in on the website, not in
  the database, so admin and seller actions get blocked. Use Google sign-in.

### Admin accounts (supabase mode)
New Google accounts start as buyers. To make someone an admin, run this in
Supabase > SQL Editor:

```sql
update public.users set role = 'admin' where email = 'their.email@gmail.com';
```

Sellers become sellers when an admin approves their application in
Admin > Seller requests.

### Supabase setup files
The `supabase/` folder holds SQL we ran in Supabase > SQL Editor:
- `rls-fixes.sql`: extra security rules (admins manage shops, products and
  orders; sellers see and update their shop's orders; buyers cancel their own
  orders; users can't change their own role)
- `stock-fix.sql`: lowers stock at checkout and puts it back when an order is
  cancelled
- `suspend-accounts.sql`: suspended accounts can still browse but can't list
  products, place orders or apply to sell
- `report-expiry.sql`: resolved reports drop off the Reports page after 30 days
- `report-buyers.sql`: lets sellers report buyers (adds `buyer` as a report
  target). **Run this before using "Report buyer" in supabase mode**, or the
  report won't save

Uploads (product photos, shop logos, payment QR codes, student IDs) are kept
in Supabase Storage.

## Project structure
- `app/` pages and routes (`seller/` and `admin/` are the dashboards)
- `components/` reusable UI (`components/ui/` holds the shadcn/ui parts)
- `lib/` types, data layer (`api.ts`, switches between Supabase and local
  mode), Supabase client (`supabase.ts`), auth, cart, wishlist and helpers
- `app/auth/callback/` where Google sign-in returns to
- `supabase/` SQL for the database rules and stock functions
- `data/` seed data
- `public/images/` product photos, shop logos and QR codes

## Limitations
Left out on purpose (see the project proposal):
- **Payment gateway:** buyers pay sellers directly in cash or by scanning the
  seller's GCash/Maya QR (shown only at checkout) and uploading proof. The site
  never holds or refunds money.
- **Delivery and couriers** (Lalamove, Grab): campus pickup or meet-up only.
- **Native mobile app:** the responsive site works in phone browsers instead.
- **AI chatbot or recommendations:** search and filters cover finding products,
  and buyers' questions (availability, meet-up times) are for the seller.
- **In-app chat:** seller contact details are shown instead.
- **Reviews and ratings.**
- **DTI/BIR registration and taxes:** each seller's own responsibility.
- **Multi-language:** English only.

Online (supabase mode), Google is the only way to sign in, so KampusMart never
stores passwords, and accounts must add a mobile number before using the site.
In local mode, Google sign-in and password reset emails are simulated, and
passwords aren't checked.

## Photo credits
- Ube pandesal: [Ptrcparian](https://commons.wikimedia.org/wiki/File:Ube_Pandesal_(Filipino_purple_yam_Bread_roll).jpg), CC BY-SA 4.0, cropped
- Chocolate chip cookies: [Lindsey Savage on Unsplash](https://unsplash.com/photos/brown-cookies-on-white-ceramic-plate-8DWN4Gui9Yk)
- Demo seller portraits (Carlo, Bea, Trisha, Marco): free photos from Unsplash. The people shown are not real sellers.
- Sample QR codes in `public/images/qr/` are generated demo codes, not real payment accounts.

## Team
| Member | Role |
|--------|------|
| Akim, Jehara Keisha U. | Presentation, Quality Assurance |
| Belocura, Lawrence M. | Frontend |
| Bumatay, Jacob Dylan S. | Technical Documentation, Presentation, Quality Assurance |
| Cablao, Paolo C. | Backend |
| Santos, Dirk Benedict E. | Quality Assurance |

Vercei link:
https://kampusmart-three.vercel.app/?fbclid=IwY2xjawWJgM1leHRuA2FlbQIxMABwZG9mBWJyaWQRMXV2NjRaSXRqZHFHVlh4UWNzcnRjBmFwcF9pZBAyMjIwMzkxNzg4MjAwODkyAAEf8viI4Pl3eRakHwiby9SyWkbMYEnTowBxGZ4GZutj8iJ0OFOF8ApaPjA7EAk_aem_V3YZjW-_7S2wXsymFfJoJQ
