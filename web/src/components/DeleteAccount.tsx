"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { backend } from "@/lib/backend";
import { BackendError } from "@/lib/backend/types";
import { errorKey, T, useT, type DictKey } from "@/lib/i18n";

export function DeleteAccount() {
  const { user, loading } = useAuth();
  const t = useT();
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DictKey | null>(null);
  const [done, setDone] = useState(false);

  if (done)
    return (
      <p role="status" className="rounded-2xl bg-leaf/10 p-5 font-bold text-leaf">
        <T k="del.done" />
      </p>
    );
  if (loading) return <div className="h-40 animate-pulse rounded-2xl bg-cream-dark" />;
  if (!user)
    return (
      <Link
        href="/login?next=/account/delete"
        className="inline-block rounded-full bg-masala px-6 py-3 font-bold text-white"
      >
        <T k="del.login" />
      </Link>
    );

  async function remove() {
    if (!window.confirm(t("del.confirm"))) return;
    setBusy(true);
    setError(null);
    try {
      await backend.deleteAccount();
      setDone(true);
    } catch (e) {
      setError(errorKey(e instanceof BackendError ? e.code : "UNKNOWN"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl border-2 border-mirchi/30 bg-white p-5">
      <h2 className="text-xl font-extrabold">
        <T k="del.title" />
      </h2>
      <p className="mt-1 text-sm text-masala-soft">+91 {user.phone}</p>
      <p className="mt-3 text-sm">
        <T k="del.what" />
      </p>
      <label className="mt-4 block text-sm font-bold">
        <T k="del.type" />
        <input
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoComplete="off"
          className="mt-1 block w-full rounded-xl border-2 border-cream-dark px-3 py-2 font-normal"
        />
      </label>
      {error && (
        <p role="alert" className="mt-3 text-sm text-mirchi">
          <T k={error} />
        </p>
      )}
      <button
        type="button"
        onClick={remove}
        disabled={busy || typed.trim().toUpperCase() !== "DELETE"}
        className="mt-4 w-full rounded-full bg-mirchi py-3 font-bold text-white disabled:opacity-40"
      >
        {busy ? "…" : <T k="del.button" />}
      </button>
    </section>
  );
}
