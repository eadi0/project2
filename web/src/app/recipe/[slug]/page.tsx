import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CookTime } from "@/components/KitMeta";
import { RecipeSteps } from "@/components/RecipeSteps";
import { JsonLd } from "@/components/JsonLd";
import { getKit, getKits } from "@/lib/catalog";
import { recipeLd } from "@/lib/seo";
import { L, T } from "@/lib/i18n";

/** This page is the QR target printed on every packet: big text, works with messy hands. */

export async function generateStaticParams() {
  const kits = await getKits();
  return kits.map((k) => ({ slug: k.slug }));
}

export async function generateMetadata(props: PageProps<"/recipe/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const kit = await getKit(slug);
  if (!kit) return {};
  return {
    title: `How to cook ${kit.name.en}`,
    description: `Step-by-step ${kit.name.en} recipe for gas, induction and pressure cooker, made with the MasalaKit packet.`,
    alternates: { canonical: `/recipe/${kit.slug}` },
  };
}

function youtubeEmbed(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? `https://www.youtube-nocookie.com/embed/${m[1]}` : null;
}

export default async function RecipePage(props: PageProps<"/recipe/[slug]">) {
  const { slug } = await props.params;
  const kit = await getKit(slug);
  if (!kit) notFound();
  const embed = kit.videoUrl ? youtubeEmbed(kit.videoUrl) : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-6">
      <JsonLd data={recipeLd(kit)} />
      <p className="text-sm font-bold uppercase tracking-wider text-mirchi">
        <T k="kit.recipe" />
      </p>
      <h1 className="text-3xl font-extrabold">
        <L v={kit.name} />
      </h1>
      <div className="mt-1">
        <CookTime minutes={kit.cookMinutes} />
      </div>

      <section className="mt-5" aria-label="Video">
        {embed ? (
          <iframe
            src={embed}
            title={`${kit.name.en} video`}
            className="aspect-video w-full rounded-2xl"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
          />
        ) : (
          <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-2xl bg-masala text-center text-cream">
            <span className="text-4xl" aria-hidden="true">
              ▶️
            </span>
            <p className="px-6 text-sm">
              <T k="recipe.novideo" />
            </p>
          </div>
        )}
      </section>

      <section className="mt-6">
        <RecipeSteps recipe={kit.recipe} checkable />
      </section>

      <Link
        href={`/kits/${kit.slug}`}
        className="mt-8 block rounded-full bg-mirchi py-3 text-center font-bold text-white"
      >
        <T k="recipe.buy" /> →
      </Link>
    </div>
  );
}
