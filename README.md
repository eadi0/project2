# MasalaKit — ek dish, ek kit

Pre-mixed masala kits measured for one meal. Full plan and page list: [PLAN.md](PLAN.md).

## Run the website

```bash
cd web
npm install
npm run dev
```

Open http://localhost:3000. Without Supabase keys the site reads the catalog from
`web/src/data/kits.json`, so it works out of the box.

## Demo mode

With no keys set, login, checkout and orders run in **demo mode**: OTP is `123456`,
orders are stored in the browser and UPI shows a fake payment sheet. Use it to show
the full flow before any accounts exist.

## Go live

### 1. Supabase
1. Create a project at supabase.com.
2. SQL editor: run `supabase/schema.sql`, then `supabase/seed.sql`.
   A database created before step 6: run `supabase/upgrade-step6.sql` once instead.
3. Authentication → Providers → **Phone**: enable it and connect an SMS provider
   (MSG91 or Twilio). For Indian numbers, register a DLT template with your SMS provider.
4. Database → Extensions: enable `pg_cron`, then run
   `select cron.schedule('release-stale-orders', '*/10 * * * *', 'select release_stale_orders()');`
   so unpaid UPI orders release their stock after 30 minutes. For the student box, also run
   `select cron.schedule('generate-box-orders', '30 0 * * *', 'select generate_box_orders()');`
   (daily). It creates each week's box order 2 days before delivery.
5. Set the database timezone to India so "today" matches your customers:
   `alter database postgres set timezone to 'Asia/Kolkata';`
6. Make yourself an admin: log in on the site once with your phone, then run
   `update profiles set role = 'admin' where phone = '91XXXXXXXXXX';`
   An **Admin** button then shows in the header (`/admin`).

### 2. Razorpay
1. Dashboard → API keys: copy the key id and secret (use test mode first).
2. Settings → Webhooks: add `https://<your-site>/api/razorpay/webhook`, with events
   `payment.captured` and `payment.failed`, and set a secret.

### 3. Environment
Copy `web/.env.example` to `web/.env.local` and fill in every value. On Vercel, add
the same variables under Project → Settings → Environment Variables.

After editing `web/src/data/kits.json`, regenerate the seed with `node supabase/gen-seed.mjs`.

## How ordering works

- Login: Supabase phone OTP in the browser.
- `POST /api/orders` runs `place_order()` **as the signed-in user**. Prices, stock,
  address and the ₹1000 COD limit are checked in the database, not trusted from the browser.
- UPI: the server creates a Razorpay order. The browser opens Razorpay Checkout, and the
  server verifies the signature (`/api/payments/verify`). The webhook is a backup if the
  browser closes. Closing the payment sheet keeps the order with a **Pay now** button.
- Every status change is written to `order_events`, which is the tracking timeline.

## Admin panel (`/admin`)

For the shop team, on phone or laptop. The labels are in English; kit names follow the language toggle.

- **Dashboard:** today's orders and sales, the to-do counts (confirm, pack, send), refunds to make,
  a **packing list** (packets needed for confirmed orders) and low stock (10 or fewer).
- **Orders:** filter by step, search by order no. or phone. Move an order forward
  (confirm → packed → shipped → out for delivery → delivered) with an optional note that the
  customer sees on their timeline, or cancel it.
  - Cancelling puts the packets back into stock.
  - A cancelled UPI order that was paid needs a refund in the Razorpay dashboard; then press **Mark refunded**.
  - Cash orders are marked paid when delivered.
  - Unpaid UPI orders can't be moved forward.
- **Products:** add or edit a kit: names (EN/HI), prices and MRP per size, what's inside,
  what to add, recipe steps for gas / induction / cooker, video link, bestseller, show/hide.
  Changes show on the shop right away. A new kit starts hidden with 0 stock.
- **Stock:** **Add** when packets arrive, **Set count** after counting the shelf.
- **Student boxes:** every box with its kits, day and address, and a button that creates the due
  weekly orders now (the same job pg_cron runs).

Every admin change goes through a checked SQL function (`admin_*` in `schema.sql`). Admins can read all
orders, but even they can't edit tables directly, and customers can't call these functions.

In demo mode, log in with **9000000000** (OTP 123456) to see the admin panel with the demo orders.
Product edits there stay in that browser; the shop pages keep showing `kits.json`.

## How the student box works

- Plans live in `web/src/data/plans.json` (Starter 3 kits −10%, Student 5 kits −15%,
  Roommates 5 kits for 2 −15%). Delivery is free. Delivery days are Mon / Wed / Fri / Sat.
- `POST /api/subscriptions` runs `create_subscription()`. It saves the box and creates the
  first order for the chosen day, at least 2 days ahead.
- No autopay: `generate_box_orders()` (daily cron) turns each week into a normal order
  2 days before delivery. Out-of-stock kits are left out of that week.
  - UPI: the customer gets a **Pay now** on their box page. An unpaid box is cancelled
    on delivery day.
  - COD: they pay cash at the door.
- Customers can change kits, skip a week, pause, resume or cancel on `/student-box/manage`.
  The tables are read-only for customers; every change goes through a checked SQL function.

## Mobile app (`mobile/`)

Expo (SDK 58, expo-router). The app reuses the website's code from `web/src/lib`
(dictionary, cart, order rules, demo + live backends), so a rule changed there changes
in both. Install both folders once:

```bash
cd web && npm install
cd ../mobile && npm install
npx expo start
```

Scan the QR code with **Expo Go** (Android/iOS). With no keys it runs in demo mode,
same as the website (OTP `123456`).

To connect it to the real backend, copy `mobile/.env.example` to `mobile/.env.local`
and fill in the Supabase URL + anon key and the website URL.

- **Screens:** tabs Home · Kits · Cart · Orders · Account; kit page, cooking mode
  (screen stays on), checkout, OTP login, order tracking, student box + manage.
- **Orders** go through the website's `/api` routes, exactly like the website.
- **UPI:** the app opens the website's `/pay` page in a secure browser sheet. Razorpay
  Checkout runs there (it opens GPay/PhonePe on the phone), the server checks the
  payment signature, and the sheet returns to the app (`masalakit://pay`). The app then
  re-reads the order, so a closed sheet never loses a payment. No Razorpay key is in the app.
- **Builds for the stores:** `npm install -g eas-cli`, `eas login`, `eas build:configure`,
  then `eas build -p android` (Play Store AAB) and `eas build -p ios`. Set the same
  `EXPO_PUBLIC_*` values as EAS environment variables. App id: `in.masalakit.app`.
- Icons and splash come from `npm run icons` in `web/` (see Launch). `eas.json` has
  `preview` (APK to share) and `production` (store) profiles.
- Checks: `npx tsc --noEmit` and `npx expo lint` in `mobile/`.

## Launch (step 6)

The full to-do list for opening the shop is in [`LAUNCH.md`](LAUNCH.md).

- **Business details:** `web/src/lib/site.ts` holds legal name, address, FSSAI number,
  GSTIN, contacts. They start as `TODO:` (shown highlighted on the policy pages).
  `npm run launch-check` lists everything still missing: TODOs, env variables, test
  Razorpay keys, http site URL.
- **Policy pages:** `/contact`, `/shipping-policy`, `/refund-policy`, `/terms`, `/privacy`,
  linked from the footer. Fees and limits come from the code, so they stay correct.
- **Account deletion:** `/account/delete` on the website and Account → Delete account
  in the app. It refuses while an order is on its way or a refund is pending. Otherwise it:
  - cancels the student box and deletes saved addresses;
  - removes name, phone and street from old orders (kept for tax);
  - deletes the login (`/api/account/delete`, needs `SUPABASE_SERVICE_ROLE_KEY`).
- **SEO:** `sitemap.xml` and `robots.txt`, a canonical link on each page, and generated
  share images (`opengraph-image`). Google structured data: Organization, Product,
  Breadcrumb, and Recipe on the recipe pages.
- **PWA:** `manifest.webmanifest` plus icons; an "Install the app" button shows in the
  footer on Android Chrome.
- **Icons:** `npm run icons` redraws every web and app icon from one SVG in
  `web/scripts/brand-icons.mjs` (needs Playwright).
- **Analytics:** set `NEXT_PUBLIC_PLAUSIBLE_DOMAIN` for cookie-free Plausible. Events:
  - `Add to cart`, `Checkout`, `Box started`, `App installed`;
  - `Purchase`, with revenue.

  QR scans arrive with `?ref=qr`.
- **Photos:** Admin → Products → Photo link (an https link; best in a public Supabase
  Storage bucket `kit-photos`, which Next.js then optimises). Kits without a photo keep
  the drawn packet.

## Checks (CI)

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and on pushes to `main`:

- **Website:** type check, lint and a production build (demo mode, no keys needed).
- **Mobile app:** type check and lint.
- **Database:** loads `schema.sql` and `seed.sql` into a fresh Postgres 16 and runs the SQL
  tests in `supabase/tests/`: admin rules, student box, photo links, account deletion.
  Run them locally against any Postgres with `PGHOST=… PGUSER=… supabase/tests/run.sh`.

## Status

- [x] Step 1: catalog, product page with recipe guide + QR, cooking mode, cart, EN/HI toggle, DB schema
- [x] Step 2: phone OTP login, checkout (Razorpay UPI + COD), order history, reorder, tracking, cancel
- [x] Step 3: student weekly box: build a box, weekly orders, change kits / skip / pause / cancel
- [x] Step 4: admin panel: dashboard + packing list, orders, products, stock, student boxes
- [x] Step 5: Expo mobile app (Android + iOS): same features as the website, shares its code
- [x] Step 6: launch: SEO, share images, analytics, PWA install, icons, policy pages, photos, account deletion, `LAUNCH.md`
