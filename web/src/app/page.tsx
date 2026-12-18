import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { KitCard } from "@/components/KitCard";
import { Packet } from "@/components/Packet";
import { getKits } from "@/lib/catalog";
import { T, type DictKey } from "@/lib/i18n";
import { organizationLd } from "@/lib/seo";

export const metadata: Metadata = { alternates: { canonical: "/" } };

const STEPS: { n: number; t: DictKey; d: DictKey; icon: string }[] = [
  { n: 1, t: "how.1.t", d: "how.1.d", icon: "🍛" },
  { n: 2, t: "how.2.t", d: "how.2.d", icon: "🍅" },
  { n: 3, t: "how.3.t", d: "how.3.d", icon: "📱" },
];

export default async function HomePage() {
  const kits = await getKits();
  const bestsellers = kits.filter((k) => k.bestseller).slice(0, 4);
  const heroKits = bestsellers.slice(0, 3);

  return (
    <>
      <JsonLd data={organizationLd()} />
      {/* Hero */}
      <section className="spice-dots overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-10 md:grid-cols-2 md:py-16">
          <div>
            <p className="inline-block rounded-full bg-haldi px-3 py-1 text-sm font-bold text-masala">
              <T k="brand.tagline" />
            </p>
            <h1 className="mt-4 text-4xl font-extrabold leading-tight md:text-5xl">
              <T k="hero.title" />
            </h1>
            <p className="mt-4 max-w-lg text-lg text-masala-soft">
              <T k="hero.sub" />
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/kits"
                className="rounded-full bg-mirchi px-6 py-3 font-bold text-white shadow-md transition hover:bg-mirchi-dark"
              >
                <T k="hero.cta" /> →
              </Link>
              <Link
                href="/student-box"
                className="rounded-full border-2 border-masala px-6 py-3 font-bold transition hover:bg-masala hover:text-cream"
              >
                <T k="hero.cta2" />
              </Link>
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
              {(["hero.badge1", "hero.badge2", "hero.badge3"] as const).map((b) => (
                <li key={b} className="flex items-center gap-1.5">
                  <span className="text-leaf">✓</span> <T k={b} />
                </li>
              ))}
            </ul>
          </div>
          <div className="relative flex h-72 items-end justify-center md:h-96">
            <div className="absolute bottom-0 h-40 w-full max-w-sm rounded-[50%] bg-haldi/40 blur-2xl" />
            {heroKits.map((k, i) => (
              <div
                key={k.slug}
                className="relative -mx-3"
                style={{ transform: `rotate(${(i - 1) * 9}deg) translateY(${i === 1 ? -20 : 0}px)`, zIndex: i === 1 ? 2 : 1 }}
              >
                <Packet kit={k} size={i === 1 ? "lg" : "md"} />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-white">
        <div className="mx-auto max-w-6xl px-4 py-12">
          <h2 className="text-2xl font-extrabold md:text-3xl">
            <T k="how.title" />
          </h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-3">
            {STEPS.map((s) => (
              <li key={s.n} className="flex gap-4 rounded-2xl bg-cream p-5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-haldi text-2xl">
                  {s.icon}
                </span>
                <div>
                  <p className="font-bold">
                    {s.n}. <T k={s.t} />
                  </p>
                  <p className="text-sm text-masala-soft">
                    <T k={s.d} />
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Bestsellers */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="flex items-end justify-between gap-4">
          <h2 className="text-2xl font-extrabold md:text-3xl">
            <T k="best.title" />
          </h2>
          <Link href="/kits" className="text-sm font-bold text-mirchi hover:underline">
            <T k="best.all" /> →
          </Link>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-5">
          {bestsellers.map((k) => (
            <KitCard key={k.slug} kit={k} />
          ))}
        </div>
      </section>

      {/* Student box */}
      <section className="mx-auto max-w-6xl px-4 pb-12">
        <div className="flex flex-col items-start gap-4 rounded-3xl bg-masala p-6 text-cream md:flex-row md:items-center md:justify-between md:p-10">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-haldi">
              <T k="box.price" />
            </p>
            <h2 className="mt-1 text-2xl font-extrabold md:text-3xl">
              📦 <T k="box.title" />
            </h2>
            <p className="mt-2 max-w-xl text-cream/80">
              <T k="box.body" />
            </p>
          </div>
          <Link
            href="/student-box"
            className="shrink-0 rounded-full bg-haldi px-6 py-3 font-bold text-masala transition hover:bg-haldi-soft"
          >
            <T k="box.cta" /> →
          </Link>
        </div>
      </section>

      {/* Brand story */}
      <section className="bg-white">
        <div className="mx-auto max-w-3xl px-4 py-12 text-center">
          <h2 className="text-2xl font-extrabold md:text-3xl">
            <T k="story.title" />
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-masala-soft">
            <T k="story.body" />
          </p>
        </div>
      </section>
    </>
  );
}
