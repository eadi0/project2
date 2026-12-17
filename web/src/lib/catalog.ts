import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import seed from "@/data/kits.json";
import seedPlans from "@/data/plans.json";
import type { CookMethod, Kit, Plan, Serves } from "./types";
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

  const { data, error } = await supabase
    .from("products")
    .select(
      "slug,name_en,name_hi,tagline_en,tagline_hi,description_en,description_hi,category,is_veg,spice_level,cook_minutes,color,is_bestseller,video_url,inside,you_need,product_variants(serves,price,mrp),recipe_steps(method,position,text_en,text_hi)",
    )
    .eq("is_active", true)
    .order("sort_order");

  if (error || !data) {
    console.error("Supabase catalog read failed, using seed data", error);
    return seed as Kit[];
  }

  return data.map((p) => {
    const recipe: Record<CookMethod, { en: string; hi: string }[]> = { gas: [], induction: [], cooker: [] };
    [...p.recipe_steps]
      .sort((a, b) => a.position - b.position)
      .forEach((s) => recipe[s.method as CookMethod].push({ en: s.text_en, hi: s.text_hi }));
    return {
      slug: p.slug,
      name: { en: p.name_en, hi: p.name_hi },
      tagline: { en: p.tagline_en, hi: p.tagline_hi },
      description: { en: p.description_en, hi: p.description_hi },
      category: p.category,
      isVeg: p.is_veg,
      spice: p.spice_level,
      cookMinutes: p.cook_minutes,
      color: p.color,
      bestseller: p.is_bestseller,
      videoUrl: p.video_url,
      inside: p.inside,
      youNeed: p.you_need,
      recipe,
      variants: [...p.product_variants]
        .sort((a, b) => a.serves - b.serves)
        .map((v) => ({ serves: v.serves as Serves, price: v.price, mrp: v.mrp })),
    } satisfies Kit;
  });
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

  const { data, error } = await supabase
    .from("subscription_plans")
    .select("slug,name_en,name_hi,kits_per_week,serves,discount_pct")
    .eq("is_active", true)
    .order("sort_order");
  if (error || !data) {
    console.error("Supabase plans read failed, using seed data", error);
    return seedPlans as Plan[];
  }
  return data.map((p) => ({
    slug: p.slug,
    name: { en: p.name_en, hi: p.name_hi },
    kitsPerWeek: p.kits_per_week,
    serves: p.serves as Serves,
    discountPct: p.discount_pct,
  }));
}
