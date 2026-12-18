import "server-only";
import { createRazorpayOrder, paymentRequest } from "./razorpay";
import { supabaseAdmin } from "./supabase";

/** Creates a Razorpay order for one of our orders and records the attempt. */
export async function startRazorpayPayment(order: { id: string; order_no: number; total: number }) {
  const rp = await createRazorpayOrder({
    amount: order.total,
    receipt: `MK${order.order_no}`,
    notes: { order_id: order.id },
  });
  const { error } = await supabaseAdmin()
    .from("payment_attempts")
    .insert({ razorpay_order_id: rp.id, order_id: order.id });
  if (error) throw error;
  return paymentRequest(rp);
}
