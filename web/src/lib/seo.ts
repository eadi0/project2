import { freshQty } from "./format";
import { BUSINESS, SITE_URL, isTodo } from "./site";
import type { Kit } from "./types";

const rupeeAmount = (paise: number) => (paise / 100).toFixed(2);
const kitImage = (kit: Kit) => kit.imageUrl ?? `${SITE_URL}/kits/${kit.slug}/opengraph-image`;

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: BUSINESS.brand,
    url: SITE_URL,
    logo: `${SITE_URL}/icons/icon-512.png`,
    ...(isTodo(BUSINESS.email) ? {} : { email: BUSINESS.email }),
    ...(isTodo(BUSINESS.phone) ? {} : { telephone: `+91${BUSINESS.phone}` }),
  };
}

export function productLd(kit: Kit) {
  const prices = kit.variants.map((v) => v.price);
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${kit.name.en} masala kit`,
    description: kit.description.en,
    image: kitImage(kit),
    sku: kit.slug,
    brand: { "@type": "Brand", name: BUSINESS.brand },
    category: "Spice mixes",
    url: `${SITE_URL}/kits/${kit.slug}`,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "INR",
      lowPrice: rupeeAmount(Math.min(...prices)),
      highPrice: rupeeAmount(Math.max(...prices)),
      offerCount: prices.length,
      availability: "https://schema.org/InStock",
    },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: `${SITE_URL}${it.path}` })),
  };
}

/** Google recipe result for the QR page; steps are the gas-stove method. */
export function recipeLd(kit: Kit) {
  const steps = kit.recipe.gas.length ? kit.recipe.gas : (kit.recipe.induction.length ? kit.recipe.induction : kit.recipe.cooker);
  return {
    "@context": "https://schema.org",
    "@type": "Recipe",
    name: kit.name.en,
    description: kit.description.en,
    image: [kitImage(kit)],
    author: { "@type": "Organization", name: BUSINESS.brand },
    recipeCuisine: "Indian",
    recipeCategory: kit.category === "dal" ? "Dal" : kit.category === "biryani" ? "Rice" : "Curry",
    totalTime: `PT${kit.cookMinutes}M`,
    recipeYield: "1 serving",
    ...(kit.isVeg ? { suitableForDiet: "https://schema.org/VegetarianDiet" } : {}),
    recipeIngredient: [`1 ${kit.name.en} MasalaKit packet (1 person)`, ...kit.youNeed.map((i) => `${freshQty(i, 1, "en")} ${i.en}`)],
    recipeInstructions: steps.map((s) => ({ "@type": "HowToStep", text: s.en })),
  };
}
