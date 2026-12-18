import Link from "next/link";
import { BUSINESS, isTodo } from "@/lib/site";

/** A business detail from lib/site.ts; unfilled ones stand out so they get noticed before launch. */
export function Biz({ v }: { v: string }) {
  if (isTodo(v)) return <mark className="rounded bg-haldi px-1 font-semibold text-masala">[{v.slice(5).trim()}]</mark>;
  return <>{v}</>;
}

export const LEGAL_LINKS = [
  { href: "/contact", label: "Contact us" },
  { href: "/shipping-policy", label: "Shipping & delivery" },
  { href: "/refund-policy", label: "Cancellation & refunds" },
  { href: "/terms", label: "Terms of use" },
  { href: "/privacy", label: "Privacy policy" },
] as const;

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="text-3xl font-extrabold">{title}</h1>
      <p className="mt-1 text-sm text-masala-soft">
        Last updated {new Date(BUSINESS.policiesUpdated).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
      </p>
      <div className="legal mt-6 space-y-4 leading-relaxed">{children}</div>
      <nav className="mt-10 flex flex-wrap gap-x-4 gap-y-2 border-t border-cream-dark pt-4 text-sm" aria-label="Policies">
        {LEGAL_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="font-semibold text-mirchi hover:underline">
            {l.label}
          </Link>
        ))}
      </nav>
    </article>
  );
}

export function H({ children }: { children: React.ReactNode }) {
  return <h2 className="pt-2 text-xl font-extrabold">{children}</h2>;
}
