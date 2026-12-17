import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import seed from "@/data/kits.json";
import seedPlans from "@/data/plans.json";
import { KIT_COLUMNS, PLAN_COLUMNS, toKits, toPlans } from "./catalog-map";
import type { Kit, Plan } from "./types";
import { getSupabase } from "./supabase";

/**
 * Catalog read. Uses Supabase when env keys are set, otherwise the bundled
 * kits.json — so the site runs locally with zero setup.
 */
export async function getKits(): Promise<Kit[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const supabase = getSupabase();
  if (!supabase) return seed as Kit[];

  const { data, error } = await supabase.from("products").select(KIT_COLUMNS).eq("is_active", true).order("sort_order");

  if (error || !data) {
    console.error("Supabase catalog read failed, using seed data", error);
    return seed as Kit[];
  }
  return toKits(data);
}

export async function getKit(slug: string): Promise<Kit | undefined> {
  const kits = await getKits();
  return kits.find((k) => k.slug === slug);
}

/** Student box plans, from Supabase when configured, else plans.json. */
export async function getPlans(): Promise<Plan[]> {
  "use cache";
  cacheLife("hours");
  cacheTag("catalog");

  const supabase = getSupabase();
  if (!supabase) return seedPlans as Plan[];

  const { data, error } = await supabase.from("subscription_plans").select(PLAN_COLUMNS).eq("is_active", true).order("sort_order");
  if (error || !data) {
    console.error("Supabase plans read failed, using seed data", error);
    return seedPlans as Plan[];
  }
  return toPlans(data);
}
