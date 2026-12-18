"use client";

import { useCallback, useState } from "react";
import { BackendError } from "@/lib/backend/types";

/** Admin screens are for the shop team, so their labels are in English; kit names follow the language toggle. */
const ERRORS: Record<string, string> = {
  NOT_ADMIN: "Only shop admins can do this.",
  NOT_SIGNED_IN: "Please log in again.",
  NOT_FOUND: "Not found. Refresh and try again.",
  ORDER_CLOSED: "This order is already delivered or cancelled.",
  BAD_STATUS: "An order can only move forward.",
  NOT_PAID: "This UPI order isn't paid yet. Wait for the payment or cancel it.",
  CANNOT_REFUND: "Only a cancelled, paid order can be marked refunded.",
  INVALID_STOCK: "Stock can't go below 0 (and at most 10,000 at a time).",
  SLUG_TAKEN: "A kit with this link name already exists.",
  NETWORK: "No connection. Check your internet.",
};
const PRODUCT_FIELDS: Record<string, string> = {
  slug: "Link name: lowercase letters, numbers and dashes only.",
  name: "Fill in the name in English and Hindi.",
  category: "Pick a category.",
  spice: "Spice must be 1, 2 or 3.",
  cookMinutes: "Cooking time must be 1-240 minutes.",
  color: "Packet colour must look like #E0712C.",
  videoUrl: "Video link must start with https://",
  imageUrl: "Photo link must start with https://",
  price: "Every size needs a price, and MRP can't be below the price.",
  sizes: "A size that was sold before can't be removed. Set its stock to 0 instead.",
  shape: "Something in the form is missing. Refresh and try again.",
};

export function adminError(e: unknown): string {
  if (e instanceof BackendError) {
    if (e.code === "INVALID_PRODUCT") return PRODUCT_FIELDS[e.detail ?? ""] ?? PRODUCT_FIELDS.shape;
    return ERRORS[e.code] ?? `Something went wrong (${e.code}).`;
  }
  return "Something went wrong. Please try again.";
}

/** runs an admin action with a busy flag and a readable error */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = useCallback(async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(adminError(e));
      return false;
    } finally {
      setBusy(false);
    }
  }, []);
  return { busy, error, setError, run };
}

export function ErrorNote({ text }: { text: string | null }) {
  if (!text) return null;
  return (
    <p role="alert" className="rounded-xl bg-mirchi/10 px-3 py-2 text-sm font-semibold text-mirchi">
      {text}
    </p>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-white p-4 shadow-sm ${className}`}>{children}</section>;
}

export function Skeleton() {
  return <div className="h-48 animate-pulse rounded-2xl bg-cream-dark" />;
}

export const inputCls =
  "w-full rounded-xl border-2 border-cream-dark bg-white px-3 py-2 text-base outline-none focus:border-haldi";
export const btn = {
  primary: "rounded-full bg-mirchi px-4 py-2 text-sm font-bold text-white disabled:opacity-50",
  dark: "rounded-full bg-masala px-4 py-2 text-sm font-bold text-cream disabled:opacity-50",
  ghost: "rounded-full border-2 border-masala/20 px-4 py-2 text-sm font-bold disabled:opacity-50",
};
