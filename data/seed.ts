// Starter data: what the site shows the first time it opens, before anyone
// adds anything. Works like a pretend database for the prototype.
// ALL DATA HERE IS FAKE: names, phone numbers and student numbers are made up,
// because this file is visible to anyone who opens the deployed site.
import type { User, Shop, Product, Announcement, Order, Report } from "@/lib/types";

// Users
// u1 = demo buyer, u2 = demo seller, u3 = demo admin (quick-login buttons).
// u4–u8 and u10–u15 own the other shops. u16 is Lawrence's own account. u9 applied to be a seller (for the admin demo).
export const seedUsers: User[] = [
  { id: "u1", name: "Juan Dela Cruz", email: "buyer@kampusmart.test", contactNumber: "09000000001", role: "buyer", studentNumber: "2023-00001-MN-0", course: "BSIT 3-1" },
  { id: "u2", name: "Mylene Santos", email: "seller@kampusmart.test", contactNumber: "09000000002", role: "seller", sellerStatus: "approved", studentNumber: "2022-00042-MN-0", course: "BSBA 4-2" },
  { id: "u3", name: "KampusMart Admin", email: "admin@kampusmart.test", contactNumber: "09000000003", role: "admin" },
  { id: "u4", name: "Carlo Reyes", email: "carlo@kampusmart.test", contactNumber: "09000000004", role: "seller", sellerStatus: "approved", studentNumber: "2022-00118-MN-0", course: "BSHM 3-2" },
  { id: "u5", name: "Bea Navarro", email: "bea@kampusmart.test", contactNumber: "09000000005", role: "seller", sellerStatus: "approved", studentNumber: "2023-00230-MN-0", course: "BFA 2-1" },
  { id: "u6", name: "Kim Santiago", email: "kim@kampusmart.test", contactNumber: "09000000006", role: "seller", sellerStatus: "approved", studentNumber: "2021-00305-MN-0", course: "BSA 4-1" },
  { id: "u7", name: "Paolo Ramos", email: "paolo@kampusmart.test", contactNumber: "09000000007", role: "seller", sellerStatus: "approved", studentNumber: "2023-00412-MN-0", course: "BSCE 2-3" },
  { id: "u8", name: "Trisha Lim", email: "trisha@kampusmart.test", contactNumber: "09000000008", role: "seller", sellerStatus: "approved", studentNumber: "2021-00577-MN-0", course: "BSEd Math 4-1" },
  { id: "u10", name: "Jun Villanueva", email: "jun@kampusmart.test", contactNumber: "09000000010", role: "seller", sellerStatus: "approved", studentNumber: "2022-00701-MN-0", course: "BSND 3-1" },
  { id: "u11", name: "Andrea Cruz", email: "andrea@kampusmart.test", contactNumber: "09000000011", role: "seller", sellerStatus: "approved", studentNumber: "2022-00745-MN-0", course: "BSBA-MM 3-2" },
  { id: "u12", name: "Lia Mendoza", email: "lia@kampusmart.test", contactNumber: "09000000012", role: "seller", sellerStatus: "approved", studentNumber: "2023-00812-MN-0", course: "BSIT 2-2" },
  { id: "u13", name: "Rina Gomez", email: "rina@kampusmart.test", contactNumber: "09000000013", role: "seller", sellerStatus: "approved", studentNumber: "2024-00833-MN-0", course: "BSOA 1-1" },
  { id: "u14", name: "Ella Bautista", email: "ella@kampusmart.test", contactNumber: "09000000014", role: "seller", sellerStatus: "approved", studentNumber: "2021-00890-MN-0", course: "BSEntrep 4-1" },
  { id: "u15", name: "Marco Aquino", email: "marco@kampusmart.test", contactNumber: "09000000015", role: "seller", sellerStatus: "approved", studentNumber: "2021-00921-MN-0", course: "BSCS 4-2" },
  // u16 = Lawrence's own seller account (real InstaPay QR on his shop)
  { id: "u16", name: "Lawrence Belocura", email: "lawrence@kampusmart.test", contactNumber: "09000000016", role: "seller", sellerStatus: "approved", studentNumber: "2023-01001-MN-0", course: "BSIT 3-1" },
  // Demo seller requests: three buyers waiting for the admin to check their student ID (Admin > Seller requests)
  { id: "u9", name: "Miguel Torres", email: "miguel@kampusmart.test", contactNumber: "09000000009", role: "buyer", sellerStatus: "pending", studentNumber: "2024-00610-MN-0", course: "BSCS 1-2", studentIdPhoto: "/images/demo/id-miguel.svg" },
  { id: "u17", name: "Angela Ramirez", email: "angela@kampusmart.test", contactNumber: "09000000017", role: "buyer", sellerStatus: "pending", studentNumber: "2023-00955-MN-0", course: "BSA 2-1", studentIdPhoto: "/images/demo/id-angela.svg" },
  { id: "u18", name: "Josh Dizon", email: "josh@kampusmart.test", contactNumber: "09000000018", role: "buyer", sellerStatus: "pending", studentNumber: "2022-01077-MN-0", course: "BSECE 3-2", studentIdPhoto: "/images/demo/id-josh.svg" },
  // Extra buyers, so the demo orders and reports come from different people
  { id: "u19", name: "Nicole Tan", email: "nicole@kampusmart.test", contactNumber: "09000000019", role: "buyer", studentNumber: "2024-00702-MN-0", course: "BSPsych 1-1" },
  { id: "u20", name: "Rafael Cruz", email: "rafael@kampusmart.test", contactNumber: "09000000020", role: "buyer", studentNumber: "2023-00488-MN-0", course: "BSME 2-2" },
  // Two more seller applications for the admin demo (Admin > Seller requests):
  // Kyla signed in with a PUP Google account, so she gets the "PUP email" tag
  { id: "u21", name: "Kyla Mendoza", email: "kyla.mendoza@iskolarngbayan.pup.edu.ph", contactNumber: "09000000021", role: "buyer", sellerStatus: "pending", studentNumber: "2024-00821-MN-0", course: "BSIT 2-1", studentIdPhoto: "/images/demo/id-kyla.svg" },
  // Mark uploaded Carlo Reyes's ID: the name doesn't match and the student number is already Carlo's,
  // so the page shows the "may be borrowed" warning. The admin should reject this one.
  { id: "u22", name: "Mark Villanueva", email: "mark@kampusmart.test", contactNumber: "09000000022", role: "buyer", sellerStatus: "pending", studentNumber: "2022-00118-MN-0", course: "BSHM 3-2", studentIdPhoto: "/images/demo/id-carlo-borrowed.svg" },
];

// Shops: two per category. "personal" = an individual selling as themselves (their photo, their name);
// otherwise it's a named shop with a logo.
// plus Lawrence's own shop (s13). ownerId links each shop to its seller above.
// Every shop has a logo in public/images/ (logo is optional: new shops show their initials).
export const seedShops: Shop[] = [
  { id: "s1", ownerId: "u2", name: "Ate Mylene's Bakery", logo: "/images/shop-mylene.png",
    description: "Fresh ube pandesal and cookies, baked every morning.", contactNumber: "09000000002",
    category: "Food", pickupPoints: ["PUP Lagoon", "Main Building lobby"], paymentQr: "/images/qr/qr-s1.png" },
  { id: "s2", ownerId: "u4", kind: "personal", name: "Carlo Reyes", logo: "/images/sellers/carlo.jpg",
    description: "I hand-pick ukay finds every weekend, wash them and sell them for students on a budget.", contactNumber: "09000000004",
    category: "Clothing", pickupPoints: ["PUP Lagoon", "Gym entrance"], paymentQr: "/images/qr/qr-s2.png" },
  { id: "s3", ownerId: "u5", kind: "personal", name: "Bea Navarro", logo: "/images/sellers/bea.jpg",
    description: "Fine arts student. I hand-paint tote bags and bookmarks and crochet between classes.", contactNumber: "09000000005",
    category: "Crafts", pickupPoints: ["Library entrance"], paymentQr: "/images/qr/qr-s3.png" },
  { id: "s4", ownerId: "u6", name: "Kislap Accessories", logo: "/images/shops/shop-s4.png",
    description: "Beaded bracelets, earrings and phone charms. Custom names available.", contactNumber: "09000000006",
    category: "Accessories", pickupPoints: ["Main Building lobby", "PUP Lagoon"], paymentQr: "/images/qr/qr-s4.png" },
  { id: "s5", ownerId: "u7", name: "Iskolar Supplies", logo: "/images/shops/shop-s5.png",
    description: "Exam essentials at student prices: bluebooks, pens, folders.", contactNumber: "09000000007",
    category: "School Supplies", pickupPoints: ["Main Building lobby", "Pureza LRT station"], paymentQr: "/images/qr/qr-s5.png" },
  { id: "s6", ownerId: "u8", kind: "personal", name: "Trisha Lim", logo: "/images/sellers/trisha.jpg",
    description: "Math education major. I tutor algebra and calculus, and format research papers and posters.", contactNumber: "09000000008",
    category: "Services", pickupPoints: ["Library entrance", "Online (Google Meet)"], paymentQr: "/images/qr/qr-s6.png" },
  { id: "s7", ownerId: "u10", name: "Kusina ni Kuya Jun", logo: "/images/shops/shop-s7.png",
    description: "Home-cooked rice meals and merienda, made fresh before 10 AM.", contactNumber: "09000000010",
    category: "Food", pickupPoints: ["PUP Lagoon"], paymentQr: "/images/qr/qr-s7.png" },
  { id: "s8", ownerId: "u11", name: "Iskolar Merch Co.", logo: "/images/shops/shop-s8.png",
    description: "Maroon-and-gold hoodies, caps and lanyards for proud Iskolars.", contactNumber: "09000000011",
    category: "Clothing", pickupPoints: ["Main Building lobby", "Gym entrance"], paymentQr: "/images/qr/qr-s8.png" },
  { id: "s9", ownerId: "u12", name: "Sticker Sining", logo: "/images/shops/shop-s9.png",
    description: "Waterproof vinyl stickers for laptops, tumblers and notebooks.", contactNumber: "09000000012",
    category: "Crafts", pickupPoints: ["PUP Lagoon", "Library entrance"], paymentQr: "/images/qr/qr-s9.png" },
  { id: "s10", ownerId: "u13", name: "Tali & Tahi", logo: "/images/shops/shop-s10.png",
    description: "Hand-knotted macramé and sewn scrunchies, small-batch.", contactNumber: "09000000013",
    category: "Accessories", pickupPoints: ["Main Building lobby"], paymentQr: "/images/qr/qr-s10.png" },
  { id: "s11", ownerId: "u14", name: "Print & Bind Hub", logo: "/images/shops/shop-s11.png",
    description: "Printing, binding and laminating near campus. Send files before 8 PM for next-day pickup.", contactNumber: "09000000014",
    category: "School Supplies", pickupPoints: ["Pureza LRT station", "Main Building lobby"], paymentQr: "/images/qr/qr-s11.png" },
  { id: "s12", ownerId: "u15", kind: "personal", name: "Marco Aquino", logo: "/images/sellers/marco.jpg",
    description: "CS senior. I shoot grad photos, help with programming projects and lay out resumes.", contactNumber: "09000000015",
    category: "Services", pickupPoints: ["PUP Lagoon", "Online (Google Meet)"], paymentQr: "/images/qr/qr-s12.png" },
  // Lawrence's shop: the only shop with a REAL payment QR (InstaPay).
  { id: "s13", ownerId: "u16", name: "Kuya Law's Lagoon Snacks", logo: "/images/shops/shop-s13.png",
    description: "Cheap, filling merienda between classes. Freshly made, sold at the Lagoon.", contactNumber: "09000000016",
    category: "Food", pickupPoints: ["PUP Lagoon", "Main Building lobby"], paymentQr: "/images/qr-real.jpg" },
];

// Products. shopId links each product to its shop.
// - Low stock (5 or less) on purpose: p2, p7, p13, p17, p29, p48, to test low-stock alerts.
// - Sold out on purpose: p10, to test the "Sold out" badge.
// - Pending on purpose: p25, p26, to test the admin's listing approval.
export const seedProducts: Product[] = [
  // ----- s1: Ate Mylene's Bakery (Food) -----
  { id: "p1", shopId: "s1", name: "Ube Cheese Pandesal (6 pcs)", photos: ["/images/products/ube-cheese-pandesal.jpg"],
    description: "Soft pandesal filled with ube halaya and cheese.", price: 90, stock: 20,
    category: "Food", status: "approved", createdAt: "2026-11-10" },
  { id: "p2", shopId: "s1", name: "Choco Chip Cookies", photos: ["/images/products/choco-chip-cookies.jpg"],
    description: "Chewy cookies, 3 pieces per pack.", price: 45, stock: 3,
    category: "Food", variants: ["Classic", "Double choco"], status: "approved", createdAt: "2026-11-12" },
  { id: "p3", shopId: "s1", name: "Leche Flan Cup", photos: ["/images/products/leche-flan.jpg"],
    description: "Smooth, creamy leche flan in a single-serve cup.", price: 55, stock: 12,
    category: "Food", status: "approved", createdAt: "2026-11-13" },
  { id: "p4", shopId: "s1", name: "Banana Bread Slice", photos: ["/images/products/banana-bread.jpg"],
    description: "Moist banana bread with walnuts, thick-cut.", price: 40, stock: 15,
    category: "Food", status: "approved", createdAt: "2026-11-14" },
  { id: "p5", shopId: "s1", name: "Iced Coffee (16 oz)", photos: ["/images/products/iced-coffee.jpg"],
    description: "Cold brew with milk. Perfect for long lab classes.", price: 60, stock: 25,
    category: "Food", variants: ["Classic", "Caramel", "Spanish latte"], status: "approved", createdAt: "2026-11-15" },

  // ----- s2: Thrift Kanto (Clothing) -----
  { id: "p6", shopId: "s2", name: "Vintage Denim Jacket", photos: ["/images/products/denim-jacket.jpg"],
    description: "Light-wash denim jacket, good condition, no stains.", price: 350, stock: 1,
    category: "Clothing", variants: ["M"], status: "approved", createdAt: "2026-11-08" },
  { id: "p7", shopId: "s2", name: "Oversized Graphic Tee", photos: ["/images/products/graphic-tee.jpg"],
    description: "Soft cotton tee with a retro print.", price: 150, stock: 4,
    category: "Clothing", variants: ["S", "M", "L", "XL"], status: "approved", createdAt: "2026-11-09" },
  { id: "p8", shopId: "s2", name: "Corduroy Pants", photos: ["/images/products/corduroy-pants.jpg"],
    description: "Brown wide-leg corduroy pants.", price: 280, stock: 2,
    category: "Clothing", variants: ["28", "30"], status: "approved", createdAt: "2026-11-11" },
  { id: "p9", shopId: "s2", name: "Knit Cardigan", photos: ["/images/products/knit-cardigan.jpg"],
    description: "Cream knit cardigan for air-conditioned classrooms.", price: 220, stock: 3,
    category: "Clothing", status: "approved", createdAt: "2026-11-14" },

  // ----- s3: Gawa ni Bea (Crafts) -----
  { id: "p10", shopId: "s3", name: "Hand-painted Tote Bag", photos: ["/images/products/tote-bag.jpg"],
    description: "Canvas tote with a hand-painted sampaguita design.", price: 250, stock: 0,
    category: "Crafts", status: "approved", createdAt: "2026-11-05" },
  { id: "p11", shopId: "s3", name: "Pressed Flower Bookmark", photos: ["/images/products/flower-bookmark.jpg"],
    description: "Real pressed flowers sealed in laminate, with ribbon.", price: 35, stock: 30,
    category: "Crafts", status: "approved", createdAt: "2026-11-07" },
  { id: "p12", shopId: "s3", name: "Crochet Keychain", photos: ["/images/products/crochet-keychain.jpg"],
    description: "Small crochet animals. Pick your favorite.", price: 80, stock: 10,
    category: "Crafts", variants: ["Bear", "Bunny", "Frog"], status: "approved", createdAt: "2026-11-12" },
  { id: "p13", shopId: "s3", name: "Mini Canvas Painting", photos: ["/images/products/mini-canvas.jpg"],
    description: "4x4 inch acrylic painting of Manila sunsets.", price: 150, stock: 5,
    category: "Crafts", status: "approved", createdAt: "2026-11-15" },

  // ----- s4: Kislap Accessories (Accessories) -----
  { id: "p14", shopId: "s4", name: "Beaded Name Bracelet", photos: ["/images/products/name-bracelet.jpg"],
    description: "Custom name in letter beads. Put your name in the order notes.", price: 60, stock: 25,
    category: "Accessories", status: "approved", createdAt: "2026-11-06" },
  { id: "p15", shopId: "s4", name: "Pearl Drop Earrings", photos: ["/images/products/pearl-earrings.jpg"],
    description: "Faux pearl earrings, hypoallergenic hooks.", price: 120, stock: 8,
    category: "Accessories", status: "approved", createdAt: "2026-11-09" },
  { id: "p16", shopId: "s4", name: "Phone Charm Strap", photos: ["/images/products/phone-charm.jpg"],
    description: "Beaded phone strap with a star charm.", price: 75, stock: 18,
    category: "Accessories", variants: ["Pastel", "Maroon & gold"], status: "approved", createdAt: "2026-11-13" },
  { id: "p17", shopId: "s4", name: "Claw Hair Clip Set", photos: ["/images/products/hair-clips.jpg"],
    description: "Set of 3 matte claw clips.", price: 99, stock: 5,
    category: "Accessories", status: "approved", createdAt: "2026-11-15" },

  // ----- s5: Iskolar Supplies (School Supplies) -----
  { id: "p18", shopId: "s5", name: "Bluebook (5 pcs)", photos: ["/images/products/bluebook.jpg"],
    description: "Standard exam booklets. Never get caught without one.", price: 25, stock: 50,
    category: "School Supplies", status: "approved", createdAt: "2026-11-04" },
  { id: "p19", shopId: "s5", name: "Gel Pen Set (6 colors)", photos: ["/images/products/gel-pens.jpg"],
    description: "0.5 mm gel pens for notes that actually look nice.", price: 85, stock: 20,
    category: "School Supplies", status: "approved", createdAt: "2026-11-08" },
  { id: "p20", shopId: "s5", name: "Long Plastic Folder", photos: ["/images/products/plastic-folder.jpg"],
    description: "Long folder with fastener, for requirements and reports.", price: 15, stock: 40,
    category: "School Supplies", variants: ["Blue", "Maroon", "Clear"], status: "approved", createdAt: "2026-11-10" },
  { id: "p21", shopId: "s5", name: "Scientific Calculator (rental, 1 week)", photos: ["/images/products/calculator.jpg"],
    description: "Borrow a scientific calculator for exam week. Return at pickup point.", price: 100, stock: 3,
    category: "School Supplies", status: "approved", createdAt: "2026-11-14" },

  // ----- s6: TutorMate & Layouts (Services) -----
  { id: "p22", shopId: "s6", name: "Math Tutoring (1 hour)", photos: ["/images/products/math-tutoring.jpg"],
    description: "Algebra, calculus or statistics. In person or online.", price: 200, stock: 6,
    category: "Services", variants: ["Algebra", "Calculus", "Statistics"], status: "approved", createdAt: "2026-11-07" },
  { id: "p23", shopId: "s6", name: "Research Paper Formatting", photos: ["/images/products/paper-formatting.jpg"],
    description: "APA 7 formatting, table of contents and references. Per paper.", price: 250, stock: 10,
    category: "Services", status: "approved", createdAt: "2026-11-11" },
  { id: "p24", shopId: "s6", name: "Event Poster Layout", photos: ["/images/products/poster-layout.jpg"],
    description: "One poster for your org event, 2 revisions included. Fully booked this week.", price: 300, stock: 0,
    category: "Services", status: "approved", createdAt: "2026-11-15" },

  // ----- s7: Kusina ni Kuya Jun (Food) -----
  { id: "p27", shopId: "s7", name: "Siomai Rice (4 pcs)", photos: ["/images/products/siomai-rice.jpg"],
    description: "Pork siomai with garlic rice, chili garlic and toyomansi on the side.", price: 55, stock: 30,
    category: "Food", status: "approved", createdAt: "2026-11-09" },
  { id: "p28", shopId: "s7", name: "Chicken Adobo Rice Meal", photos: ["/images/products/adobo-rice.jpg"],
    description: "Classic chicken adobo with rice and a boiled egg.", price: 75, stock: 20,
    category: "Food", status: "approved", createdAt: "2026-11-11" },
  { id: "p29", shopId: "s7", name: "Turon (3 pcs)", photos: ["/images/products/turon.jpg"],
    description: "Banana and langka turon, crispy caramel coating.", price: 30, stock: 4,
    category: "Food", status: "approved", createdAt: "2026-11-15" },

  // ----- s8: Iskolar Merch Co. (Clothing) -----
  { id: "p30", shopId: "s8", name: "Maroon Pullover Hoodie", photos: ["/images/products/maroon-hoodie.jpg"],
    description: "Heavy cotton hoodie with gold embroidered \"Iskolar\" text.", price: 550, stock: 14,
    category: "Clothing", variants: ["S", "M", "L", "XL"], status: "approved", createdAt: "2026-11-03" },
  { id: "p31", shopId: "s8", name: "Embroidered Dad Cap", photos: ["/images/products/dad-cap.jpg"],
    description: "Adjustable maroon cap with gold embroidery.", price: 250, stock: 9,
    category: "Clothing", status: "approved", createdAt: "2026-11-06" },
  { id: "p32", shopId: "s8", name: "Lanyard with ID Holder", photos: ["/images/products/lanyard.jpg"],
    description: "Maroon-and-gold lanyard with a clear ID holder.", price: 80, stock: 40,
    category: "Clothing", status: "approved", createdAt: "2026-11-10" },

  // ----- s9: Sticker Sining (Crafts) -----
  { id: "p33", shopId: "s9", name: "Vinyl Sticker Pack (10 pcs)", photos: ["/images/products/sticker-pack.jpg"],
    description: "Waterproof stickers with Filipino food and jeepney designs.", price: 60, stock: 35,
    category: "Crafts", status: "approved", createdAt: "2026-11-05" },
  { id: "p34", shopId: "s9", name: "Custom Sticker Sheet", photos: ["/images/products/custom-stickers.jpg"],
    description: "Send your design or photo; we print a full A5 sheet.", price: 120, stock: 15,
    category: "Crafts", status: "approved", createdAt: "2026-11-10" },
  { id: "p35", shopId: "s9", name: "Holographic Laptop Sticker", photos: ["/images/products/holo-sticker.jpg"],
    description: "Big holographic sticker that shines under classroom lights.", price: 25, stock: 50,
    category: "Crafts", variants: ["Sun", "Moon", "Lagoon"], status: "approved", createdAt: "2026-11-13" },

  // ----- s10: Tali & Tahi (Accessories) -----
  { id: "p36", shopId: "s10", name: "Macramé Bag Strap", photos: ["/images/products/macrame-strap.jpg"],
    description: "Detachable strap for tote bags and tumblers.", price: 150, stock: 6,
    category: "Accessories", status: "approved", createdAt: "2026-11-07" },
  { id: "p37", shopId: "s10", name: "Scrunchie Set (3 pcs)", photos: ["/images/products/scrunchies.jpg"],
    description: "Satin scrunchies in neutral colors.", price: 70, stock: 22,
    category: "Accessories", status: "approved", createdAt: "2026-11-10" },
  { id: "p38", shopId: "s10", name: "Woven Coin Purse", photos: ["/images/products/coin-purse.jpg"],
    description: "Small zip purse for jeep fare and LRT cards.", price: 90, stock: 11,
    category: "Accessories", status: "approved", createdAt: "2026-11-14" },

  // ----- s11: Print & Bind Hub (School Supplies) -----
  { id: "p39", shopId: "s11", name: "Black & White Printing (per page)", photos: ["/images/products/bw-printing.jpg"],
    description: "Short or long bond paper. Send your PDF in the order notes link.", price: 2, stock: 500,
    category: "School Supplies", variants: ["Short", "Long", "A4"], status: "approved", createdAt: "2026-11-02" },
  { id: "p40", shopId: "s11", name: "Colored Printing (per page)", photos: ["/images/products/color-printing.jpg"],
    description: "Full-color print for reports and visual aids.", price: 10, stock: 300,
    category: "School Supplies", variants: ["Short", "Long", "A4"], status: "approved", createdAt: "2026-11-02" },
  { id: "p41", shopId: "s11", name: "Spiral Binding", photos: ["/images/products/spiral-binding.jpg"],
    description: "Plastic spiral binding with clear cover, up to 100 pages.", price: 35, stock: 40,
    category: "School Supplies", status: "approved", createdAt: "2026-11-06" },
  { id: "p42", shopId: "s11", name: "ID Laminating", photos: ["/images/products/laminating.jpg"],
    description: "Laminate your ID or certificate (up to A4).", price: 20, stock: 60,
    category: "School Supplies", status: "approved", createdAt: "2026-11-09" },

  // ----- s12: Snap & Code (Services) -----
  { id: "p43", shopId: "s12", name: "Grad Photo Session (30 min)", photos: ["/images/products/grad-photos.jpg"],
    description: "On-campus shoot at the Lagoon or Main Building, 15 edited photos.", price: 500, stock: 5,
    category: "Services", status: "approved", createdAt: "2026-11-04" },
  { id: "p44", shopId: "s12", name: "Programming Help (1 hour)", photos: ["/images/products/programming-help.jpg"],
    description: "Debugging and explaining Java, Python or web projects. Stock = open slots.", price: 250, stock: 8,
    category: "Services", variants: ["Java", "Python", "Web"], status: "approved", createdAt: "2026-11-12" },
  { id: "p45", shopId: "s12", name: "Resume Layout", photos: ["/images/products/resume-layout.jpg"],
    description: "Clean one-page resume for OJT applications, 1 revision.", price: 150, stock: 10,
    category: "Services", status: "approved", createdAt: "2026-11-15" },

  // ----- s13: Kuya Law's Lagoon Snacks (Food) -----
  { id: "p46", shopId: "s13", name: "Cheesy Kikiam Cup", photos: ["/images/products/kikiam-cup.jpg"],
    description: "Fried kikiam with cheese sauce and sweet-spicy dip.", price: 35, stock: 25,
    category: "Food", status: "approved", createdAt: "2026-11-14" },
  { id: "p47", shopId: "s13", name: "Calamares (1 cup)", photos: ["/images/products/calamares.jpg"],
    description: "Crispy squid rings with vinegar dip.", price: 50, stock: 18,
    category: "Food", status: "approved", createdAt: "2026-11-15" },
  { id: "p48", shopId: "s13", name: "Buko Pandan Shake", photos: ["/images/products/buko-pandan-shake.jpg"],
    description: "Cold buko pandan with real coconut strips.", price: 45, stock: 5,
    category: "Food", variants: ["Regular", "Large"], status: "approved", createdAt: "2026-11-16" },

  // ----- Waiting for admin approval (not shown in the catalog yet) -----
  { id: "p25", shopId: "s1", name: "Ensaymada (4 pcs)", photos: ["/images/products/ensaymada.jpg"],
    description: "Buttery ensaymada topped with cheese and sugar.", price: 120, stock: 10,
    category: "Food", status: "pending", createdAt: "2026-11-16" },
  { id: "p26", shopId: "s4", name: "Initial Necklace", photos: ["/images/products/initial-necklace.jpg"],
    description: "Gold-tone necklace with your initial.", price: 150, stock: 12,
    category: "Accessories", status: "pending", createdAt: "2026-11-16" },
];

// Announcements shown on the home page (newest first).
export const seedAnnouncements: Announcement[] = [
  { id: "a3", title: "Finals week pickup hours", body: "Sellers may take longer to confirm orders during finals. Plan your pickups early.", createdAt: "2026-11-16" },
  { id: "a2", title: "New: Services category", body: "You can now book tutoring, formatting and layout services from fellow students.", createdAt: "2026-11-12" },
  { id: "a1", title: "Welcome to KampusMart", body: "Verified student sellers are now open for orders.", createdAt: "2026-11-01" },
];

// Demo dates are worked out from "now" when the site loads, so the demo always looks fresh:
// recent orders were placed a few hours ago, pickups are later today or tomorrow,
// and completed sales fall on the last 7 days (so the sales charts have bars).
const HOUR = 60 * 60 * 1000;
const ago = (hours: number) => new Date(Date.now() - hours * HOUR).toISOString();
const ahead = (hours: number) => new Date(Date.now() + hours * HOUR).toISOString();

// Demo orders in every stage, so each dashboard has something to show:
// Juan (Student demo) has one order per stage, Ate Mylene's Bakery (Seller demo) has new, in-progress,
// completed and cancelled orders, and the admin sees all of them.
export const seedOrders: Order[] = [
  // Juan's orders (My orders): one in each stage
  // (not from Ate Mylene's Bakery, so it doesn't get mixed up with the order placed live in the demo)
  { id: "d1jpend", buyerId: "u1", shopId: "s3", items: [{ productId: "p11", name: "Pressed Flower Bookmark", price: 35, quantity: 2 }], total: 70,
    pickupPoint: "Library entrance", schedule: ahead(20), paymentMethod: "cash", status: "Pending", createdAt: ago(1) },
  { id: "d2jconf", buyerId: "u1", shopId: "s7", items: [{ productId: "p28", name: "Chicken Adobo Rice Meal", price: 75, quantity: 1 }], total: 75,
    pickupPoint: "PUP Lagoon", schedule: ahead(22), paymentMethod: "maya", proofOfPayment: "/images/demo/proof-2.svg", notes: "Extra rice please", status: "Confirmed", createdAt: ago(5) },
  { id: "d3jredy", buyerId: "u1", shopId: "s4", items: [{ productId: "p17", name: "Claw Hair Clip Set", price: 99, quantity: 1 }], total: 99,
    pickupPoint: "Main Building lobby", schedule: ahead(3), paymentMethod: "gcash", proofOfPayment: "/images/demo/proof-3.svg", status: "Ready for Pickup", createdAt: ago(26) },
  { id: "d4jdone", buyerId: "u1", shopId: "s2", items: [{ productId: "p7", name: "Oversized Graphic Tee", price: 150, quantity: 1, variant: "M" }], total: 150,
    pickupPoint: "Gym entrance", schedule: ago(70), paymentMethod: "cash", status: "Completed", createdAt: ago(96) },
  { id: "d5jcanc", buyerId: "u1", shopId: "s9", items: [{ productId: "p33", name: "Vinyl Sticker Pack (10 pcs)", price: 60, quantity: 2 }], total: 120,
    pickupPoint: "PUP Lagoon", schedule: ago(50), paymentMethod: "cash", status: "Cancelled", createdAt: ago(100) },

  // Ate Mylene's Bakery (Seller demo): new and in-progress orders from other buyers
  { id: "d6mpend", buyerId: "u19", shopId: "s1", items: [{ productId: "p2", name: "Choco Chip Cookies", price: 45, quantity: 2, variant: "Double choco" }], total: 90,
    pickupPoint: "Main Building lobby", schedule: ahead(24), paymentMethod: "gcash", proofOfPayment: "/images/demo/proof-1.svg", status: "Pending", createdAt: ago(2) },
  { id: "d7mconf", buyerId: "u20", shopId: "s1", items: [{ productId: "p5", name: "Iced Coffee (16 oz)", price: 60, quantity: 2, variant: "Caramel" }], total: 120,
    pickupPoint: "PUP Lagoon", schedule: ahead(6), paymentMethod: "cash", status: "Confirmed", createdAt: ago(8) },
  { id: "d8mredy", buyerId: "u19", shopId: "s1", items: [{ productId: "p3", name: "Leche Flan Cup", price: 55, quantity: 2 }], total: 110,
    pickupPoint: "Main Building lobby", schedule: ahead(2), paymentMethod: "cash", status: "Ready for Pickup", createdAt: ago(20) },
  { id: "d9mcanc", buyerId: "u20", shopId: "s1", items: [{ productId: "p4", name: "Banana Bread Slice", price: 40, quantity: 3 }], total: 120,
    pickupPoint: "PUP Lagoon", schedule: ago(30), paymentMethod: "cash", status: "Cancelled", createdAt: ago(54) },

  // Completed sales over the last 7 days (fill the seller and admin sales charts)
  { id: "dam1", buyerId: "u19", shopId: "s1", items: [{ productId: "p1", name: "Ube Cheese Pandesal (6 pcs)", price: 90, quantity: 2 }], total: 180,
    pickupPoint: "PUP Lagoon", schedule: ago(140), paymentMethod: "cash", status: "Completed", createdAt: ago(144) },
  { id: "dam2", buyerId: "u20", shopId: "s1", items: [{ productId: "p5", name: "Iced Coffee (16 oz)", price: 60, quantity: 1, variant: "Spanish latte" }], total: 60,
    pickupPoint: "Main Building lobby", schedule: ago(115), paymentMethod: "gcash", proofOfPayment: "/images/demo/proof-2.svg", status: "Completed", createdAt: ago(120) },
  { id: "dam3", buyerId: "u1", shopId: "s1", items: [{ productId: "p3", name: "Leche Flan Cup", price: 55, quantity: 3 }], total: 165,
    pickupPoint: "PUP Lagoon", schedule: ago(92), paymentMethod: "cash", status: "Completed", createdAt: ago(98) },
  { id: "dam4", buyerId: "u4", shopId: "s1", items: [{ productId: "p4", name: "Banana Bread Slice", price: 40, quantity: 2 }, { productId: "p5", name: "Iced Coffee (16 oz)", price: 60, quantity: 2, variant: "Classic" }], total: 200,
    pickupPoint: "PUP Lagoon", schedule: ago(68), paymentMethod: "maya", proofOfPayment: "/images/demo/proof-3.svg", status: "Completed", createdAt: ago(72) },
  { id: "dam5", buyerId: "u19", shopId: "s1", items: [{ productId: "p2", name: "Choco Chip Cookies", price: 45, quantity: 2, variant: "Classic" }], total: 90,
    pickupPoint: "Main Building lobby", schedule: ago(44), paymentMethod: "cash", status: "Completed", createdAt: ago(48) },
  { id: "dam6", buyerId: "u20", shopId: "s1", items: [{ productId: "p1", name: "Ube Cheese Pandesal (6 pcs)", price: 90, quantity: 3 }], total: 270,
    pickupPoint: "PUP Lagoon", schedule: ago(20), paymentMethod: "gcash", proofOfPayment: "/images/demo/proof-1.svg", status: "Completed", createdAt: ago(24) },
  // Other shops' sales and orders (for the admin's marketplace-wide numbers)
  { id: "dao1", buyerId: "u19", shopId: "s8", items: [{ productId: "p30", name: "Maroon Pullover Hoodie", price: 550, quantity: 1, variant: "M" }], total: 550,
    pickupPoint: "Gym entrance", schedule: ago(118), paymentMethod: "gcash", proofOfPayment: "/images/demo/proof-2.svg", status: "Completed", createdAt: ago(122) },
  { id: "dao2", buyerId: "u20", shopId: "s11", items: [{ productId: "p41", name: "Spiral Binding", price: 35, quantity: 2 }], total: 70,
    pickupPoint: "Main Building lobby", schedule: ago(66), paymentMethod: "cash", status: "Completed", createdAt: ago(70) },
  { id: "dao3", buyerId: "u1", shopId: "s13", items: [{ productId: "p48", name: "Buko Pandan Shake", price: 45, quantity: 2, variant: "Large" }], total: 90,
    pickupPoint: "PUP Lagoon", schedule: ago(40), paymentMethod: "cash", status: "Completed", createdAt: ago(46) },
  { id: "dao4", buyerId: "u19", shopId: "s6", items: [{ productId: "p22", name: "Math Tutoring (1 hour)", price: 200, quantity: 1, variant: "Calculus" }], total: 200,
    pickupPoint: "Library entrance", schedule: ahead(28), paymentMethod: "maya", proofOfPayment: "/images/demo/proof-3.svg", status: "Pending", createdAt: ago(3) },
  { id: "dao5", buyerId: "u20", shopId: "s5", items: [{ productId: "p18", name: "Bluebook (5 pcs)", price: 25, quantity: 2 }], total: 50,
    pickupPoint: "Main Building lobby", schedule: ahead(5), paymentMethod: "cash", status: "Confirmed", createdAt: ago(6) },
];

// Demo reports (Admin > Reports): four open ones to handle live (one is a seller reporting a buyer), and one already resolved
export const seedReports: Report[] = [
  { id: "dr1", reporterId: "u19", target: { type: "product", id: "p17" }, reason: "Item not received: Seller didn't show up at the Main Building lobby and stopped replying.", status: "open" },
  { id: "dr2", reporterId: "u1", target: { type: "shop", id: "s9" }, reason: "Wrong or misleading info: The stickers I got looked very different from the photos.", status: "open" },
  { id: "dr3", reporterId: "u20", target: { type: "product", id: "p43" }, reason: "Rude or suspicious seller: Asked me to send the full payment to a different number first.", status: "open" },
  { id: "dr5", reporterId: "u7", target: { type: "buyer", id: "u20" }, reason: "Order #dao5 · Rude or suspicious buyer: Kept asking to move the meet-up off campus at night.", status: "open" },
  { id: "dr4", reporterId: "u1", target: { type: "shop", id: "s5" }, reason: "Something else: Pickup was 30 minutes late, but the seller apologized.", status: "resolved", resolvedAt: ago(72) },
];
