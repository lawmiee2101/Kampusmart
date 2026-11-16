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
**Buyer:** sign up / log in, browse and search by category and price,
product and shop pages, cart, checkout with pickup point and schedule,
cash or GCash/Maya with proof-of-payment upload, order tracking, wishlist

**Seller:** apply with student ID, shop profile and QR code, add/edit
products and stock, accept/decline orders, update order status,
sales summary, low-stock and new-order alerts

**Admin:** approve sellers and listings, monitor orders, handle reports,
post announcements

## Run it locally
1. Install Node.js 20 or later
2. `git clone <repo-url>` and `cd kampusmart`
3. `npm install`
4. `npm run dev`
5. Open http://localhost:3000

## Demo accounts
| Role   | Email                   |
|--------|-------------------------|
| Buyer  | buyer@kampusmart.test   |
| Seller | seller@kampusmart.test  |
| Admin  | admin@kampusmart.test   |

Data is stored in your browser's localStorage. Use "Reset demo data"
in the admin dashboard to restore the starting data.

## Project structure
- `app/` pages and routes
- `components/` reusable UI
- `lib/` types, data layer, auth and cart state
- `data/` seed data
- `public/images/` product photos and logos

## Limitations
No payment gateway, delivery, native app, AI, chat, reviews, or
multi-language support (see project proposal).

## Team
- Akim, Jehara Keisha U. — <part you built>
- Beloura, Lawrence M. — <part you built>
- Bumatay, Jacob Dylan S. — <part you built>
- Cablao, Paolo C. — <part you built>
- Santos, Dirk Benedict E. — <part you built>