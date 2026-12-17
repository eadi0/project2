import { bearerToken, json, supabaseAdmin, supabaseAsUser } from "@/lib/server/supabase";
import { createRazorpayOrder, paymentRequest, razorpayConfigured } from "@/lib/server/razorpay";

/** New Razorpay order for an unpaid UPI order (customer closed the payment sheet, payment failed...). */
export async function POST(req: Request) {
  const token = bearerToken(req);
  if (!token) return json({ error: "NOT_SIGNED_IN" }, 401);
  if (!razorpayConfigured()) return json({ error: "UPI_UNAVAILABLE" }, 503);

  const body = await req.json().catch(() => null);
  const orderId = body?.orderId;
  if (typeof orderId !== "string" || !/^[0-9a-f-]{36}$/i.test(orderId)) return json({ error: "INVALID_REQUEST" }, 400);

  // read as the user, so RLS guarantees they own it
  const { data: order } = await supabaseAsUser(token)
    .from("orders")
    .select("id,order_no,total,status,payment_method,payment_status")
    .eq("id", orderId)
    .maybeSingle();
  if (!order) return json({ error: "NOT_FOUND" }, 404);
  if (order.payment_method !== "upi" || order.payment_status === "paid" || order.status !== "placed") {
    return json({ error: "CANNOT_PAY" }, 409);
  }

  try {
    const rp = await createRazorpayOrder({
      amount: order.total,
      receipt: `MK${order.order_no}`,
      notes: { order_id: order.id },
    });
    const { error } = await supabaseAdmin()
      .from("payment_attempts")
      .insert({ razorpay_order_id: rp.id, order_id: order.id });
    if (error) throw error;
    return json({ payment: paymentRequest(rp) });
  } catch (e) {
    console.error("Razorpay retry failed for order", order.id, e);
    return json({ error: "PAYMENT_INIT_FAILED" }, 502);
  }
}
