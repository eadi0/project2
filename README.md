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
3. Authentication → Providers → **Phone**: enable it and connect an SMS provider
   (MSG91 or Twilio). For Indian numbers, register a DLT template with your SMS provider.
4. Database → Extensions: enable `pg_cron`, then run
   `select cron.schedule('release-stale-orders', '*/10 * * * *', 'select release_stale_orders()');`
   so unpaid UPI orders release their stock after 30 minutes. For the student box, also run
   `select cron.schedule('generate-box-orders', '30 0 * * *', 'select generate_box_orders()');`
   (daily). It creates each week's box order 2 days before delivery.
5. Set the database timezone to India so "today" matches your customers:
   `alter database postgres set timezone to 'Asia/Kolkata';`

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

## Status

- [x] Step 1: catalog, product page with recipe guide + QR, cooking mode, cart, EN/HI toggle, DB schema
- [x] Step 2: phone OTP login, checkout (Razorpay UPI + COD), order history, reorder, tracking, cancel
- [x] Step 3: student weekly box: build a box, weekly orders, change kits / skip / pause / cancel
- [ ] Step 4: admin panel
- [ ] Step 5: Expo mobile app
