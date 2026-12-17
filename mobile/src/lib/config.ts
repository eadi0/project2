/**
 * Set in mobile/.env (see .env.example). Without EXPO_PUBLIC_SUPABASE_URL the app
 * runs in demo mode, like the website: OTP 123456, data on this phone only.
 */
export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL;
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
/** the website: its /api routes place orders, /pay runs Razorpay */
export const SITE_URL = (process.env.EXPO_PUBLIC_SITE_URL ?? "https://masalakit.in").replace(/\/$/, "");
export const SUPPORT_WHATSAPP = process.env.EXPO_PUBLIC_SUPPORT_WHATSAPP ?? "";
export const IS_LIVE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
