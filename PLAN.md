# MasalaKit — "Ek Dish, Ek Kit"

Pre-mixed masala packets, measured for one meal. Target users: hostel/PG students
and beginner cooks who don't know how much masala to add.

## 1. Tech stack

| Layer | Choice | Why |
|---|---|---|
| Website | Next.js 16 (App Router) + Tailwind v4 | SEO for the catalog, fast static pages, server actions |
| Mobile app | React Native (Expo, expo-router) | One codebase for Android + iOS; shares types and data with the website |
| Backend | **Supabase** (Postgres + Auth + Storage + Edge Functions) | Built-in phone OTP, SQL for orders/stock, row-level security, free tier |
| Payments | Razorpay (UPI, cards) + COD | Standard in India; UPI intent works well on mobile |
| SMS OTP | Supabase Auth phone provider via MSG91 or Twilio | Plugs into Supabase directly |
| Hosting | Vercel (web), Expo EAS (app builds) | Zero-ops |

**Why Supabase over Firebase:** orders, stock and subscriptions are relational data,
reports are plain SQL, and stock can be decremented inside one transaction.

## 2. Repo layout

```
project2/
├── PLAN.md
├── supabase/
│   ├── schema.sql          tables, enums, RLS policies, place_order() function
│   └── seed.sql            generated from web/src/data/kits.json
├── web/                    Next.js website + admin panel (/admin)
│   └── src/
│       ├── app/            routes (see page list)
│       ├── components/     UI pieces
│       ├── data/kits.json  catalog seed (single source for seed.sql + offline mode)
│       └── lib/            data access, i18n, cart, supabase client
└── mobile/                 Expo app (reuses web/src/lib)
```

## 3. Page list

### Website (customer)
| Route | Page | Step |
|---|---|---|
| `/` | Home: brand story, "ek dish, ek kit", how it works, bestsellers, student box CTA | 1 ✅ |
| `/kits` | Catalog with Veg/Non-veg filter, price from 1-person size | 1 ✅ |
| `/kits/[slug]` | Product: size 1/2/4, add to cart, what's inside, what you need, recipe tabs (gas / induction / cooker), QR code | 1 ✅ |
| `/recipe/[slug]` | QR target: video + step-by-step, big text, works while cooking | 1 ✅ |
| `/cart` | Cart: qty, size, totals, free delivery threshold | 1 ✅ |
| `/login` | Phone OTP login | 2 ✅ |
| `/checkout` | Address, UPI (Razorpay) / COD, place order | 2 ✅ |
| `/orders` | Order history + **Reorder** button | 2 ✅ |
| `/orders/[id]` | Order tracking timeline | 2 ✅ |
| `/student-box` | Weekly kit box: pick a plan (3 or 5 kits), kits, delivery day, start | 3 ✅ |
| `/student-box/manage` | My box: change kits, skip a week, pause/resume, cancel, pay this week | 3 ✅ |
| `/account` | Profile, saved addresses | later |
| `/account/delete` | Delete account (also the Play Store deletion URL) | 6 ✅ |
| `/contact`, `/terms`, `/privacy`, `/refund-policy`, `/shipping-policy` | Legal pages | 6 ✅ |

### Admin (`/admin`, role = admin only)
| Route | Page | Step |
|---|---|---|
| `/admin` | Dashboard: today's orders, revenue, to-do counts, packing list, low stock | 4 ✅ |
| `/admin/products` | Add/edit kit, prices per size, recipe steps, video link, active toggle | 4 ✅ |
| `/admin/orders` | Order list, search, status update with note, cancel + refund | 4 ✅ |
| `/admin/stock` | Stock per size: add arrived packets, set counted stock, low-stock filter | 4 ✅ |
| `/admin/boxes` | Student boxes, next delivery dates, create due box orders now | 4 ✅ |

### Mobile app (Expo) — step 5 ✅
Tabs: **Home · Kits · Cart · Orders · Account**, plus kit page, cooking mode (with video),
checkout, OTP login, order tracking, student box + manage. Same Supabase backend and
`/api` routes; shares the website's `lib` code. UPI runs Razorpay Checkout on the
website's `/pay` page in a browser sheet that returns to the app, so no native
Razorpay SDK or key is needed in the app.

## 4. Data model (Supabase)

- `profiles` (id → auth.users, phone, name, role)
- `products` (slug, name_en/hi, tagline, description, category, is_veg, spice_level,
  cook_minutes, color, video_url, is_bestseller, is_active)
- `product_variants` (product_id, serves 1/2/4, price, mrp, stock, sku)
- `recipe_steps` (product_id, method gas/induction/cooker, position, text_en, text_hi)
- `addresses`, `orders`, `order_items`, `order_events` (tracking timeline)
- `subscription_plans`, `subscriptions`, `subscription_items`
- `place_order()` SQL function: checks stock, decrements it, creates order + items in one transaction
- RLS: catalog is public read; users read/write only their own orders and addresses; admins read everything and change data only through checked `admin_*` functions

Money is stored in **paise** (integers) everywhere.

## 5. Build steps

1. **Foundation + catalog (this step)** — plan, DB schema + seed, website shell,
   warm theme, EN/HI toggle, home, catalog, product page, recipe/QR page, cart.
   Runs without Supabase keys (falls back to `kits.json`).
2. **Auth + checkout + orders** — phone OTP, address, Razorpay UPI + COD,
   Razorpay webhook to mark paid, order history, reorder, tracking.
3. **Student box subscription** — plans, kit picker, Razorpay subscriptions, pause/skip.
4. **Admin panel** — products, variants/stock, orders, subscriptions.
5. **Mobile app** ✅ — Expo app with the same features.
6. **Launch** ✅ — SEO (sitemap, share images, Google data), analytics, PWA install, brand icons,
   legal pages (FSSAI no., refund policy), product photos, account deletion, launch checklist
   (`LAUNCH.md`). Real photos, videos and business details come from the owner.

## 6. Design

- Colors: haldi yellow `#F2A900`, mirchi red `#B8321F`, garam-masala brown `#4A2617`,
  cream background `#FFF7E8`, leaf green `#2F7D32` (veg mark / success).
- Font: Mukta (Latin + Devanagari in one family, so Hindi looks right).
- Mobile-first: bottom tab bar on phones, big tap targets, no heavy images
  (kit packets are drawn in CSS until real photos are ready).
