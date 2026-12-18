"use server";

import { updateTag } from "next/cache";
import { after } from "next/server";
import { headers } from "next/headers";
import { supabaseAsUser } from "@/lib/server/supabase";

/**
 * Called by the admin panel after a product change. Expires the shop's cached
 * catalog, then re-requests the shop pages that show it: a prerendered page is
 * rebuilt in the background on its first visit after a change, so that first
 * visit is ours, not a customer's. Checks the caller is an admin.
 */
export async function refreshCatalog(accessToken: string, slug: string): Promise<{ ok: boolean }> {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !accessToken) return { ok: false };
  const { data, error } = await supabaseAsUser(accessToken).rpc("is_admin");
  if (error || data !== true) return { ok: false };
  updateTag("catalog");

  const h = await headers();
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const safeSlug = /^[a-z0-9-]{1,60}$/.test(slug) ? slug : null;
  const paths = ["/", "/kits", "/student-box", ...(safeSlug ? [`/kits/${safeSlug}`, `/recipe/${safeSlug}`] : [])];
  after(async () => {
    await Promise.all(paths.map((p) => fetch(origin + p, { cache: "no-store" }).catch(() => {})));
  });
  return { ok: true };
}
