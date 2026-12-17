import type { Metadata } from "next";
import Link from "next/link";
import { BoxManager } from "@/components/BoxManager";
import { getKits, getPlans } from "@/lib/catalog";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "My student box" };

export default async function ManageBoxPage() {
  const [kits, plans] = await Promise.all([getKits(), getPlans()]);
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/student-box" className="text-sm text-masala-soft hover:underline">
        ← <T k="box.title" />
      </Link>
      <h1 className="mt-2 text-3xl font-extrabold">
        <T k="bxm.title" />
      </h1>
      <BoxManager kits={kits} plans={plans} />
    </div>
  );
}
