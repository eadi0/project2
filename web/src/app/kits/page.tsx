import type { Metadata } from "next";
import { KitGrid } from "@/components/KitGrid";
import { getKits } from "@/lib/catalog";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "All masala kits" };

export default async function KitsPage() {
  const kits = await getKits();
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">
        <T k="catalog.title" />
      </h1>
      <p className="mt-1 text-masala-soft">
        <T k="catalog.sub" />
      </p>
      <KitGrid kits={kits} />
    </div>
  );
}
