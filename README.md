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
   so unpaid UPI orders release their stock after 30 minutes.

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

## Status

- [x] Step 1: catalog, product page with recipe guide + QR, cooking mode, cart, EN/HI toggle, DB schema
- [x] Step 2: phone OTP login, checkout (Razorpay UPI + COD), order history, reorder, tracking, cancel
- [ ] Step 3: student weekly box subscription
- [ ] Step 4: admin panel
- [ ] Step 5: Expo mobile app
