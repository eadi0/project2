import { json, supabaseAdmin } from "@/lib/server/supabase";
import { verifyPaymentSignature } from "@/lib/server/razorpay";

/**
 * Called by the browser right after Razorpay Checkout succeeds.
 * The signature proves Razorpay approved this payment for an order we created.
 * The webhook does the same job if the browser never gets here.
 */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = body ?? {};
  if (![razorpay_order_id, razorpay_payment_id, razorpay_signature].every((v) => typeof v === "string" && v.length < 200)) {
    return json({ error: "INVALID_REQUEST" }, 400);
  }
  if (!verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature)) {
    return json({ error: "PAYMENT_VERIFY_FAILED" }, 400);
  }

  const { data, error } = await supabaseAdmin().rpc("mark_order_paid", {
    p_razorpay_order: razorpay_order_id,
    p_payment_id: razorpay_payment_id,
  });
  if (error) {
    console.error("mark_order_paid failed", razorpay_order_id, error);
    return json({ error: "PAYMENT_VERIFY_FAILED" }, 500);
  }
  return json({ orderId: data.id, paymentStatus: data.payment_status });
}
