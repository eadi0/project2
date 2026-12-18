"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { adminBackend } from "@/lib/admin";
import { useAuth } from "@/lib/auth";
import { useCart } from "@/lib/cart";
import { T, useLang, type DictKey } from "@/lib/i18n";

const NAV: { href: string; k: DictKey; icon: string }[] = [
  { href: "/", k: "nav.home", icon: "🏠" },
  { href: "/kits", k: "nav.kits", icon: "🧂" },
  { href: "/student-box", k: "nav.box", icon: "📦" },
  { href: "/orders", k: "nav.orders", icon: "🧾" },
];

function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

type NavLinkProps = { href: string; className: (active: boolean) => string; children: React.ReactNode };

function ActiveLink({ href, className, children }: NavLinkProps) {
  const pathname = usePathname();
  return (
    <Link href={href} className={className(isActive(pathname, href))} aria-current={isActive(pathname, href) ? "page" : undefined}>
      {children}
    </Link>
  );
}

/**
 * The pathname is request data on dynamic routes, so the highlighted state
 * streams in; the plain link is part of the static shell.
 */
function NavLink(props: NavLinkProps) {
  return (
    <Suspense
      fallback={
        <Link href={props.href} className={props.className(false)}>
          {props.children}
        </Link>
      }
    >
      <ActiveLink {...props} />
    </Suspense>
  );
}

export function LangToggle() {
  const { lang, setLang } = useLang();
  return (
    <div role="group" aria-label="Language" className="flex rounded-full border border-masala/20 bg-white p-0.5 text-sm">
      {(["en", "hi"] as const).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`rounded-full px-3 py-1 font-semibold transition ${
            lang === l ? "bg-masala text-cream" : "text-masala hover:bg-cream-dark"
          }`}
        >
          {l === "en" ? "EN" : "हिं"}
        </button>
      ))}
    </div>
  );
}

function CartButton() {
  const { count } = useCart();
  return (
    <Link
      href="/cart"
      aria-label="Cart"
      className="relative flex h-10 w-10 items-center justify-center rounded-full bg-haldi text-lg text-masala shadow-sm"
    >
      🛒
      {count > 0 && (
        <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-mirchi px-1 text-[11px] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}

function LoginLink() {
  const { user, loading } = useAuth();
  if (loading || user) return null;
  return (
    <Link href="/login" className="hidden rounded-full px-3 py-2 text-sm font-bold text-mirchi hover:bg-cream-dark md:block">
      <T k="nav.login" />
    </Link>
  );
}

/** shop staff get a shortcut to the admin panel */
function AdminLink() {
  const { user } = useAuth();
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    let live = true;
    if (user) adminBackend.isAdmin().then((ok) => live && setAdmin(ok), () => {});
    return () => {
      live = false;
    };
  }, [user]);
  if (!user || !admin) return null;
  return (
    <Link href="/admin" className="rounded-full bg-masala px-3 py-2 text-xs font-bold text-cream">
      Admin
    </Link>
  );
}

export function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-cream-dark bg-cream/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element -- tiny SVG logo, nothing to optimise */}
          <img src="/icons/logo.svg" alt="" width={36} height={36} className="h-9 w-9" />
          <span className="leading-tight">
            <span className="block text-lg font-extrabold">MasalaKit</span>
            <span className="block text-[11px] font-medium text-mirchi">
              <T k="brand.tagline" />
            </span>
          </span>
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {NAV.map((n) => (
            <NavLink
              key={n.href}
              href={n.href}
              className={(active) =>
                `rounded-full px-4 py-2 text-sm font-semibold transition ${active ? "bg-masala text-cream" : "hover:bg-cream-dark"}`
              }
            >
              <T k={n.k} />
            </NavLink>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <AdminLink />
          <LangToggle />
          <LoginLink />
          <span className="hidden md:block">
            <CartButton />
          </span>
        </div>
      </div>
    </header>
  );
}

/** Thumb-reachable tab bar on phones. */
export function BottomNav() {
  const { count } = useCart();
  const items = [...NAV.slice(0, 3), { href: "/cart", k: "nav.cart" as const, icon: "🛒" }, NAV[3]];
  return (
    <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-cream-dark bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-5">
        {items.map((n) => {
          return (
            <li key={n.href}>
              <NavLink
                href={n.href}
                className={(active) =>
                  `relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${
                    active ? "text-mirchi" : "text-masala-soft"
                  }`
                }
              >
                <span className="text-xl" aria-hidden="true">
                  {n.icon}
                </span>
                <T k={n.k} />
                {n.href === "/cart" && count > 0 && (
                  <span className="absolute right-3 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-mirchi px-1 text-[10px] text-white">
                    {count}
                  </span>
                )}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
