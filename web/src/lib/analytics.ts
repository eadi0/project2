/**
 * Cookie-free analytics with Plausible (plausible.io or self-hosted), only when
 * NEXT_PUBLIC_PLAUSIBLE_DOMAIN is set. No cookies, so no consent banner is needed.
 * Goals to create in Plausible: Add to cart, Checkout, Purchase (revenue), Box started,
 * App installed. Packet QR scans show up as source "qr" (the QR link ends in ?ref=qr).
 */
type Props = Record<string, string | number | boolean>;
type Plausible = (event: string, options?: { props?: Props; revenue?: { currency: string; amount: number } }) => void;

export const ANALYTICS_DOMAIN = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ?? "";
export const ANALYTICS_SRC = process.env.NEXT_PUBLIC_PLAUSIBLE_SRC || "https://plausible.io/js/script.revenue.js";

export function track(event: string, props?: Props, revenuePaise?: number) {
  if (typeof window === "undefined" || !ANALYTICS_DOMAIN) return;
  const plausible = (window as unknown as { plausible?: Plausible }).plausible;
  plausible?.(event, {
    props,
    ...(revenuePaise ? { revenue: { currency: "INR", amount: revenuePaise / 100 } } : {}),
  });
}
