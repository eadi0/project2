import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

const API = () => process.env.RAZORPAY_API_BASE ?? "https://api.razorpay.com/v1";
const keyId = () => process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
const keySecret = () => process.env.RAZORPAY_KEY_SECRET;

export function razorpayConfigured(): boolean {
  return Boolean(keyId() && keySecret());
}

export type RazorpayOrder = { id: string; amount: number; currency: string };

/** https://razorpay.com/docs/api/orders/create/ */
export async function createRazorpayOrder(input: {
  amount: number; // paise
  receipt: string;
  notes: Record<string, string>;
}): Promise<RazorpayOrder> {
  const res = await fetch(`${API()}/orders`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Basic " + Buffer.from(`${keyId()}:${keySecret()}`).toString("base64"),
    },
    body: JSON.stringify({ amount: input.amount, currency: "INR", receipt: input.receipt, notes: input.notes }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Razorpay order create failed: ${res.status} ${await res.text()}`);
  return res.json();
}

function safeEqualHex(expected: string, given: string): boolean {
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(given, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Checkout handler signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret) */
export function verifyPaymentSignature(razorpayOrderId: string, paymentId: string, signature: string): boolean {
  const secret = keySecret();
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(`${razorpayOrderId}|${paymentId}`).digest("hex");
  return safeEqualHex(expected, signature);
}

/** Webhook signature: HMAC_SHA256(raw body, webhook secret) in X-Razorpay-Signature */
export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !signature) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}

export function paymentRequest(order: RazorpayOrder) {
  return { kind: "razorpay" as const, keyId: keyId()!, razorpayOrderId: order.id, amount: order.amount };
}
