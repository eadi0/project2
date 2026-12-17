"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { adminBackend } from "@/lib/admin";
import { RequireAuth, useAuth } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { Skeleton } from "./ui";

const TABS = [
  { href: "/admin", label: "Dashboard", icon: "📊" },
  { href: "/admin/orders", label: "Orders", icon: "🧾" },
  { href: "/admin/products", label: "Products", icon: "🧂" },
  { href: "/admin/stock", label: "Stock", icon: "📦" },
  { href: "/admin/boxes", label: "Student boxes", icon: "🎒" },
];

function Tabs() {
  const pathname = usePathname();
  return (
    <>
      {TABS.map((t) => {
        const active = t.href === "/admin" ? pathname === "/admin" : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-bold ${active ? "bg-masala text-cream" : "bg-white text-masala"}`}
          >
            <span aria-hidden="true">{t.icon}</span> {t.label}
          </Link>
        );
      })}
    </>
  );
}

function Gate({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    let live = true;
    adminBackend.isAdmin().then((ok) => live && setAllowed(ok), () => live && setAllowed(false));
    return () => {
      live = false;
    };
  }, [user?.id]);

  if (allowed === null) return <Skeleton />;
  if (!allowed) {
    return (
      <div className="rounded-2xl bg-white p-6 text-center shadow-sm">
        <p className="text-4xl" aria-hidden="true">🔒</p>
        <p className="mt-2 text-lg font-bold">This page is only for the MasalaKit team.</p>
        <p className="mt-1 text-sm text-masala-soft">
          {backend.mode === "demo"
            ? "Demo: log out, then log in with 9000000000 and OTP 123456 to see the admin panel."
            : "Ask the owner to make your account an admin."}
        </p>
        <button type="button" onClick={() => backend.signOut()} className="mt-4 rounded-full border-2 border-masala/20 px-4 py-2 text-sm font-bold">
          Log out
        </button>
      </div>
    );
  }
  return <>{children}</>;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="text-2xl font-extrabold">Admin</h1>
        {backend.mode === "demo" && (
          <span className="rounded-full bg-haldi-soft px-3 py-1 text-xs font-bold">Demo data · this browser only</span>
        )}
      </div>
      <nav aria-label="Admin" className="-mx-4 mb-5 flex gap-2 overflow-x-auto px-4 pb-1">
        <Suspense fallback={null}>
          <Tabs />
        </Suspense>
      </nav>
      <RequireAuth>
        <Gate>{children}</Gate>
      </RequireAuth>
    </div>
  );
}
