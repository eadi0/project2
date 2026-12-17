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

## Connect Supabase

1. Create a Supabase project.
2. In the SQL editor run `supabase/schema.sql`, then `supabase/seed.sql`.
3. Copy `web/.env.example` to `web/.env.local` and fill in the URL and anon key.

After editing `web/src/data/kits.json`, regenerate the seed with `node supabase/gen-seed.mjs`.

## Status

- [x] Step 1: catalog, product page with recipe guide + QR, cooking mode, cart, EN/HI toggle, DB schema
- [ ] Step 2: phone OTP login, checkout (Razorpay UPI + COD), order history, reorder, tracking
- [ ] Step 3: student weekly box subscription
- [ ] Step 4: admin panel
- [ ] Step 5: Expo mobile app
