import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = () => process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const NO_SESSION = { auth: { persistSession: false, autoRefreshToken: false } } as const;

/** Acts as the signed-in user: row-level security and auth.uid() apply. */
export function supabaseAsUser(accessToken: string): SupabaseClient {
  return createClient(url()!, anonKey()!, {
    ...NO_SESSION,
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}

/** Service role: bypasses RLS. Only for payment bookkeeping on the server. */
export function supabaseAdmin(): SupabaseClient {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url() || !key) throw new Error("SUPABASE_SERVICE_ROLE_KEY is not set");
  return createClient(url()!, key, NO_SESSION);
}

export function bearerToken(req: Request): string | null {
  const h = req.headers.get("authorization");
  return h?.startsWith("Bearer ") ? h.slice(7) : null;
}

/** Turns a Postgres exception like "OUT_OF_STOCK:Egg Curry" into a code + detail. */
export function dbErrorCode(message: string | undefined): { code: string; detail?: string } {
  const known = [
    "NOT_SIGNED_IN",
    "NOT_ADMIN",
    "EMPTY_CART",
    "INVALID_QTY",
    "INVALID_ADDRESS",
    "OUT_OF_STOCK",
    "ITEM_UNAVAILABLE",
    "COD_LIMIT",
    "CANNOT_CANCEL",
    "NOT_FOUND",
    "KIT_COUNT",
    "PLAN_UNAVAILABLE",
    "INVALID_DAY",
    "ALREADY_SUBSCRIBED",
    "NO_SUBSCRIPTION",
    "NOT_ACTIVE",
    "OPEN_ORDERS",
    "ADMIN_ACCOUNT",
  ];
  const [code, detail] = (message ?? "").split(":", 2);
  return known.includes(code) ? { code, detail } : { code: "UNKNOWN" };
}

export function json(data: unknown, status = 200) {
  return Response.json(data, { status });
}
