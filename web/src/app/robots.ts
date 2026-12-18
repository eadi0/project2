import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // personal and transactional pages have nothing for search engines
      disallow: ["/admin", "/api/", "/cart", "/checkout", "/login", "/orders", "/pay", "/student-box/manage"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
