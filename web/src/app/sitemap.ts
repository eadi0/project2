import type { MetadataRoute } from "next";
import { getKits } from "@/lib/catalog";
import { SITE_URL } from "@/lib/site";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const kits = await getKits();
  const page = (path: string, priority: number, changeFrequency: "daily" | "weekly" | "monthly" = "weekly") => ({
    url: `${SITE_URL}${path}`,
    priority,
    changeFrequency,
  });
  return [
    page("/", 1, "daily"),
    page("/kits", 0.9, "daily"),
    page("/student-box", 0.8),
    ...kits.flatMap((k) => [page(`/kits/${k.slug}`, 0.8), page(`/recipe/${k.slug}`, 0.6, "monthly")]),
    ...["/contact", "/shipping-policy", "/refund-policy", "/terms", "/privacy", "/account/delete"].map((p) => page(p, 0.2, "monthly")),
  ];
}
