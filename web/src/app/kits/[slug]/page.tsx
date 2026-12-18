import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CookTime, SpiceLevel, VegMark } from "@/components/KitMeta";
import { KitPurchase } from "@/components/KitPurchase";
import { KitVisual } from "@/components/Packet";
import { RecipeQR } from "@/components/RecipeQR";
import { RecipeSteps } from "@/components/RecipeSteps";
import { JsonLd } from "@/components/JsonLd";
import { getKit, getKits } from "@/lib/catalog";
import { breadcrumbLd, productLd } from "@/lib/seo";
import { L, T } from "@/lib/i18n";

export async function generateStaticParams() {
  const kits = await getKits();
  return kits.map((k) => ({ slug: k.slug }));
}

export async function generateMetadata(props: PageProps<"/kits/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const kit = await getKit(slug);
  if (!kit) return {};
  const title = `${kit.name.en} masala kit`;
  return {
    title,
    description: `${kit.tagline.en}. ${kit.description.en}`,
    alternates: { canonical: `/kits/${kit.slug}` },
    openGraph: { title, description: kit.tagline.en, url: `/kits/${kit.slug}`, ...(kit.imageUrl ? { images: [kit.imageUrl] } : {}) },
  };
}

export default async function KitPage(props: PageProps<"/kits/[slug]">) {
  const { slug } = await props.params;
  const kit = await getKit(slug);
  if (!kit) notFound();

  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <JsonLd data={productLd(kit)} />
      <JsonLd data={breadcrumbLd([{ name: "Kits", path: "/kits" }, { name: kit.name.en, path: `/kits/${kit.slug}` }])} />
      <nav className="text-sm text-masala-soft">
        <Link href="/kits" className="hover:underline">
          ← <T k="nav.kits" />
        </Link>
      </nav>

      <div className="mt-4 grid gap-8 md:grid-cols-2">
        <div className="spice-dots flex items-center justify-center rounded-3xl bg-haldi-soft/60 py-10">
          <KitVisual kit={kit} size="lg" priority />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-3">
            <VegMark isVeg={kit.isVeg} />
            <SpiceLevel level={kit.spice} />
            <CookTime minutes={kit.cookMinutes} />
          </div>
          <h1 className="mt-2 text-3xl font-extrabold md:text-4xl">
            <L v={kit.name} />
          </h1>
          <p className="mt-1 text-lg font-semibold text-mirchi">
            <L v={kit.tagline} />
          </p>
          <p className="mt-3 text-masala-soft">
            <L v={kit.description} />
          </p>
          <div className="mt-6">
            <KitPurchase kit={kit} />
          </div>
        </div>
      </div>

      <div className="mt-10 grid gap-8 md:grid-cols-[1fr_2fr]">
        <aside className="space-y-6">
          <section className="rounded-2xl bg-white p-5 shadow-sm">
            <h2 className="font-bold">
              📦 <T k="kit.inside" />
            </h2>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm">
              {kit.inside.map((i) => (
                <li key={i.en}>
                  <L v={i} />
                </li>
              ))}
            </ul>
          </section>
          <section className="flex items-center gap-4 rounded-2xl bg-masala p-5 text-cream">
            <div className="shrink-0 rounded-lg bg-white p-1">
              <RecipeQR slug={kit.slug} />
            </div>
            <div>
              <p className="text-sm">
                <T k="kit.qr" />
              </p>
              <Link
                href={`/recipe/${kit.slug}`}
                className="mt-2 inline-block rounded-full bg-haldi px-4 py-1.5 text-sm font-bold text-masala"
              >
                <T k="kit.openrecipe" /> →
              </Link>
            </div>
          </section>
        </aside>

        <section>
          <h2 className="mb-4 text-2xl font-extrabold">
            👩‍🍳 <T k="kit.recipe" />
          </h2>
          <RecipeSteps recipe={kit.recipe} />
        </section>
      </div>
    </div>
  );
}
