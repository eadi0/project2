import Link from "next/link";
import { T, type DictKey } from "@/lib/i18n";

/** Placeholder for routes built in later steps (see PLAN.md). */
export function ComingSoon({ title, icon }: { title: DictKey; icon: string }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center">
      <p className="text-6xl" aria-hidden="true">
        {icon}
      </p>
      <h1 className="mt-4 text-3xl font-extrabold">
        <T k={title} />
      </h1>
      <p className="mt-2 inline-block rounded-full bg-haldi px-3 py-1 text-sm font-bold">
        <T k="soon" />
      </p>
      <div>
        <Link href="/kits" className="mt-6 inline-block font-bold text-mirchi hover:underline">
          <T k="best.all" /> →
        </Link>
      </div>
    </div>
  );
}
