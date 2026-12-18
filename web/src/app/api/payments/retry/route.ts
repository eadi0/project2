import { startRazorpayPayment } from "@/lib/server/payments";
import { razorpayConfigured } from "@/lib/server/razorpay";
import { bearerToken, json, supabaseAsUser } from "@/lib/server/supabase";

/** New Razorpay order for an unpaid UPI order (sheet closed, payment failed, or a new student box week). */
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
    return json({ payment: await startRazorpayPayment(order) });
  } catch (e) {
    console.error("Razorpay retry failed for order", order.id, e);
    return json({ error: "PAYMENT_INIT_FAILED" }, 502);
  }
}
