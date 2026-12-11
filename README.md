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
shop pages, wishlist, cart with options (size, flavor), checkout with any
on-campus pickup point and schedule, cash or GCash/Maya with the seller's QR
code and proof-of-payment upload, order tracking, report a shop or product

**Seller:** apply with student number, course and student ID photo, edit the
shop profile (name, logo, description, category, pickup points, QR code),
add/edit/remove products with photos and options, adjust stock, accept,
prepare, complete or decline orders (declined items go back into stock),
sales summary, low-stock and new-order alerts. Services (tutoring,
layouts, commissions) are worded as bookings: open slots instead of stock,
"Book a slot" instead of "Add to cart", and "Fully booked" instead of "Sold out"

**Admin:** overview with sales and order reports, approve or reject sellers,
approve or remove listings, monitor all orders, browse users and shops, suspend accounts (a suspended seller's shop is paused:
hidden from buyers, but they can still finish or decline orders they already have),
handle reports, post announcements, "Reset demo data"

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
No payment gateway, delivery, native app, AI, chat, reviews, or
multi-language support (see project proposal). Google sign-in and password
reset emails are simulated in local mode, and passwords aren't checked there.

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