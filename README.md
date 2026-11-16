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
- React Context + localStorage for state and data (prototype)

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
sales summary, low-stock and new-order alerts

**Admin:** overview with sales and order reports, approve or reject sellers,
approve or remove listings, monitor all orders, browse users and shops,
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
4. `npm run dev`
5. Open http://localhost:3000 (or the "Network" link to test on your phone
   while it's on the same Wi-Fi)

For presentations, run `npm run demo` instead. It builds the site once and
serves the fast production version, so pages switch almost instantly.

## Demo accounts
Log in with any password, or use the Student / Seller / Admin buttons.

| Role   | Email                   |
|--------|-------------------------|
| Buyer  | buyer@kampusmart.test   |
| Seller | seller@kampusmart.test  |
| Admin  | admin@kampusmart.test   |

Data is stored in your browser's localStorage. Use "Reset demo data"
on the admin overview to restore the starting data.

## Project structure
- `app/` pages and routes (`seller/` and `admin/` are the dashboards)
- `components/` reusable UI (`components/ui/` holds the shadcn/ui parts)
- `lib/` types, data layer (`api.ts`), auth, cart, wishlist and helpers
- `data/` seed data
- `public/images/` product photos, shop logos and QR codes

## Limitations
No payment gateway, delivery, native app, AI, chat, reviews, or
multi-language support (see project proposal). Google sign-in and password
reset emails are simulated, and passwords aren't checked, because the
prototype has no server.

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