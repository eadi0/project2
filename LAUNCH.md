# Launch checklist

Everything in the code is ready. The items here need **you**: real business details,
registrations and accounts. Work top to bottom; `npm run launch-check` (in `web/`)
catches the ones the code can see.

> This is a practical checklist, not legal or tax advice. Confirm the rules for your
> state and turnover with a CA and a lawyer before you sell.

## 1. Business and food rules

- [ ] **FSSAI.** You must have it before selling packaged food. Small businesses
      (turnover under about ₹12 lakh a year) usually need **Basic Registration**; above that,
      a **State Licence**. Apply and check the current limits at foscos.fssai.gov.in.
      You get a 14-digit number.
- [ ] **Packet label.** Each kit packet needs:
  - FSSAI logo and number
  - product name and ingredients (in descending order)
  - net quantity and MRP (inclusive of all taxes)
  - packed-on / best-before dates and batch number
  - manufacturer or packer name and address
  - green veg mark (or brown non-veg mark)
  - allergens, e.g. cashew or peanut
  - customer care phone and email
  - the recipe QR (step 5 below)
- [ ] **GST.** Ask a CA whether you must register now (turnover limits, selling across
      states and selling through marketplaces all change the answer). If you register,
      put the GSTIN in `web/src/lib/site.ts`.
- [ ] **Business details.** Fill every `TODO:` in `web/src/lib/site.ts`: legal name,
      address, email, phone, WhatsApp, FSSAI number, grievance officer, court city,
      delivery areas. They show in the footer, the policy pages and Google's data.
- [ ] **Policies.** Read `/terms`, `/privacy`, `/refund-policy` and `/shipping-policy`
      on the site, change anything that doesn't match how you work, and have a lawyer review them.

## 2. Accounts and hosting

- [ ] **Domain.** Buy it (e.g. masalakit.in) and set `NEXT_PUBLIC_SITE_URL=https://…`.
- [ ] **Vercel.** Import the GitHub repo, set Root Directory to `web`, add every variable
      from `web/.env.example`, and connect the domain.
- [ ] **Supabase (production).** Follow README → Go live → Supabase: schema, seed,
      phone login, pg_cron jobs, timezone, your admin account.
      - A database created before step 6: run `supabase/upgrade-step6.sql` once.
      - Storage: create a **public** bucket `kit-photos` for product photos.
      - Database → Backups: check daily backups are on (paid plan).
      - Auth → Phone: add 1–2 **test phone numbers** with a fixed OTP for app store reviewers.
- [ ] **SMS (DLT).** Register your sender ID and OTP template on a DLT portal through your
      SMS provider (MSG91 / Twilio). Without it, OTPs to Indian numbers are blocked.
- [ ] **Razorpay live mode.** Submit KYC. Razorpay checks that the site shows contact
      details, terms, privacy, refund and shipping policies (all ready, once the TODOs are filled).
      Then:
      - switch to the `rzp_live_` keys;
      - add the webhook `https://<domain>/api/razorpay/webhook` (`payment.captured`,
        `payment.failed`) with its secret;
      - make sure `RAZORPAY_API_BASE` is **not** set.
- [ ] **Analytics (optional).** Add the site on plausible.io, set
      `NEXT_PUBLIC_PLAUSIBLE_DOMAIN`, then add goals: `Add to cart`, `Checkout`,
      `Purchase` (with revenue, INR), `Box started`, `App installed`.

## 3. Content

- [ ] **Photos.** Shoot each kit (packet + cooked dish, square, at least 1000 px), upload
      to the `kit-photos` bucket, and paste each link in Admin → Products → Photo link.
- [ ] **Videos.** Record one short cooking video per kit and upload it to YouTube
      (unlisted is fine). Paste the link in Admin → Products → video.
- [ ] **QR codes.** Download each kit's QR from its product page and print it on the
      packet. Test the printed QR with 2–3 phones, in normal kitchen light.

## 4. Before you open

- [ ] `cd web && npm run launch-check` shows no ✘.
- [ ] Place real test orders on the live site:
  - one UPI order: refund it from Razorpay, then mark it refunded in admin;
  - one COD order: mark it packed → shipped → delivered;
  - one student box.
- [ ] Try the site on a cheap Android phone over mobile data.
- [ ] Google **Search Console**: add the domain and submit `https://<domain>/sitemap.xml`.
- [ ] Check a kit page with Google's Rich Results Test (Product + Recipe should show).

## 5. App stores

- [ ] `mobile/.env.local` → EAS environment variables (`EXPO_PUBLIC_*`), then
      `eas build -p android --profile production` and `eas build -p ios --profile production`.
- [ ] **Google Play** (one-time $25):
  - Data safety form: phone number, name, address and purchase history are collected,
    for app functionality; payments are handled by Razorpay.
  - Privacy policy URL: `https://<domain>/privacy`.
  - **Account deletion URL:** `https://<domain>/account/delete`.
  - Reviewer login: one of the Supabase test phone numbers.
- [ ] **Apple App Store** ($99/year):
  - In-app account deletion is required; it is in Account → Delete account.
  - Give reviewers the test phone number and OTP in App Review notes.
  - Physical goods use Razorpay, not Apple in-app purchase, which Apple allows.
