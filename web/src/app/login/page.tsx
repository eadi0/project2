import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
import { T } from "@/lib/i18n";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-10">
      <p className="text-5xl" aria-hidden="true">
        📱
      </p>
      <h1 className="mt-3 text-3xl font-extrabold">
        <T k="auth.title" />
      </h1>
      <p className="mt-1 mb-6 text-masala-soft">
        <T k="auth.sub" />
      </p>
      <Suspense fallback={<div className="h-48 animate-pulse rounded-3xl bg-cream-dark" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
