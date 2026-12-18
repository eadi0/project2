import type { Metadata } from "next";
import Link from "next/link";
import { BoxBuilder } from "@/components/BoxBuilder";
import { getKits, getPlans } from "@/lib/catalog";
import { T } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Student weekly box",
  description: "3 or 5 masala kits every week, delivered free to your hostel or PG. Save up to 15%. Skip or pause anytime.",
  alternates: { canonical: "/student-box" },
};

export default async function StudentBoxPage() {
  const [kits, plans] = await Promise.all([getKits(), getPlans()]);
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold uppercase tracking-wider text-mirchi">
            <T k="box.price" />
          </p>
          <h1 className="text-3xl font-extrabold md:text-4xl">
            📦 <T k="box.title" />
          </h1>
        </div>
        <Link href="/student-box/manage" className="shrink-0 rounded-full border-2 border-masala px-3 py-1.5 text-sm font-bold">
          <T k="bxm.title" />
        </Link>
      </div>
      <ul className="mt-4 grid gap-2 text-sm sm:grid-cols-3">
        {(["bx.how1", "bx.how2", "bx.how3"] as const).map((k) => (
          <li key={k} className="flex gap-2 rounded-2xl bg-white p-3 shadow-sm">
            <span className="text-leaf">✓</span>
            <T k={k} />
          </li>
        ))}
      </ul>
      <div className="mt-6">
        <BoxBuilder kits={kits} plans={plans} />
      </div>
    </div>
  );
}
