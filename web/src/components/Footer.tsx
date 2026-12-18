import Link from "next/link";
import { T } from "@/lib/i18n";
import { BUSINESS, isTodo } from "@/lib/site";
import { InstallButton } from "./InstallButton";
import { LEGAL_LINKS } from "./LegalPage";

export function Footer() {
  return (
    <footer className="border-t border-cream-dark bg-masala px-4 py-8 pb-24 text-center text-sm text-cream/80 md:pb-8">
      <p className="font-bold text-haldi">MasalaKit</p>
      <p>
        <T k="footer.made" />
      </p>
      <InstallButton />
      <nav aria-label="Policies" className="mx-auto mt-5 flex max-w-xl flex-wrap justify-center gap-x-4 gap-y-2">
        {LEGAL_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="hover:text-haldi hover:underline">
            {l.label}
          </Link>
        ))}
      </nav>
      <p className="mt-5 text-xs text-cream/60">
        {isTodo(BUSINESS.legalName) ? "MasalaKit" : BUSINESS.legalName}
        {!isTodo(BUSINESS.fssai) && <> · FSSAI Lic. No. {BUSINESS.fssai}</>}
        {BUSINESS.gstin && <> · GSTIN {BUSINESS.gstin}</>}
      </p>
    </footer>
  );
}
