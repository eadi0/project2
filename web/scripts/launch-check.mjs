// Pre-launch checklist for the website. Run: npm run launch-check
// Reads .env.local (or the real environment on Vercel) and src/lib/site.ts.
import { readFileSync } from "node:fs";

const problems = [];
const warnings = [];
const env = (k) => (process.env[k] ?? "").trim();

// 1. business details
const site = readFileSync(new URL("../src/lib/site.ts", import.meta.url), "utf8");
for (const m of site.matchAll(/^\s*(\w+): "TODO: ([^"]*)"/gm)) problems.push(`src/lib/site.ts → ${m[1]}: ${m[2]}`);
const fssai = site.match(/fssai: "(\d+)"/)?.[1];
if (fssai && fssai.length !== 14) problems.push("src/lib/site.ts → fssai must be 14 digits");

// 2. environment
const required = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "NEXT_PUBLIC_RAZORPAY_KEY_ID",
  "RAZORPAY_KEY_SECRET",
  "RAZORPAY_WEBHOOK_SECRET",
];
for (const k of required) if (!env(k)) problems.push(`env ${k} is empty`);
if (env("NEXT_PUBLIC_SITE_URL") && !env("NEXT_PUBLIC_SITE_URL").startsWith("https://"))
  problems.push("env NEXT_PUBLIC_SITE_URL must be the https:// address printed on packet QR codes");
if (env("NEXT_PUBLIC_RAZORPAY_KEY_ID").startsWith("rzp_test_")) warnings.push("Razorpay is in TEST mode (rzp_test_ key): no real money is collected");
if (env("RAZORPAY_API_BASE")) problems.push("env RAZORPAY_API_BASE must not be set in production (test harness only)");
if (!env("NEXT_PUBLIC_PLAUSIBLE_DOMAIN")) warnings.push("analytics off: set NEXT_PUBLIC_PLAUSIBLE_DOMAIN to count visits and sales");

for (const w of warnings) console.log(`⚠  ${w}`);
if (problems.length) {
  console.log(`\n✘ ${problems.length} thing(s) to fix before launch:`);
  for (const p of problems) console.log(`  - ${p}`);
  process.exit(1);
}
console.log("✔ ready to launch");
