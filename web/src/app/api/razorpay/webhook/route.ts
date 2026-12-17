import { json, supabaseAdmin } from "@/lib/server/supabase";
import { verifyWebhookSignature } from "@/lib/server/razorpay";

/**
 * Razorpay webhook (Dashboard → Settings → Webhooks).
 * URL: https://<your-site>/api/razorpay/webhook
 * Events: payment.captured, payment.failed
 */
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-razorpay-signature"))) {
    return json({ error: "INVALID_SIGNATURE" }, 401);
  }

  const event = JSON.parse(raw) as {
    event: string;
    payload?: { payment?: { entity?: { id: string; order_id: string } } };
  };
  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id) return json({ ok: true, ignored: event.event });

  const db = supabaseAdmin();
  if (event.event === "payment.captured") {
    const { error } = await db.rpc("mark_order_paid", { p_razorpay_order: payment.order_id, p_payment_id: payment.id });
    // NOT_FOUND = not one of our orders (e.g. another app on the same account): acknowledge it
    if (error && !error.message.startsWith("NOT_FOUND")) {
      console.error("webhook mark_order_paid failed", payment.order_id, error);
      return json({ error: "RETRY" }, 500); // Razorpay retries non-2xx responses
    }
  } else if (event.event === "payment.failed") {
    const { error } = await db.rpc("mark_payment_failed", { p_razorpay_order: payment.order_id });
    if (error) {
      console.error("webhook mark_payment_failed failed", payment.order_id, error);
      return json({ error: "RETRY" }, 500);
    }
  }
  return json({ ok: true });
}
