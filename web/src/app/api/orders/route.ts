import { bearerToken, dbErrorCode, json, supabaseAdmin, supabaseAsUser } from "@/lib/server/supabase";
import { createRazorpayOrder, paymentRequest, razorpayConfigured } from "@/lib/server/razorpay";

type Body = {
  items: { slug: string; serves: number; qty: number }[];
  address: Record<string, unknown>;
  payment: "upi" | "cod";
};

function isBody(b: unknown): b is Body {
  if (!b || typeof b !== "object") return false;
  const { items, address, payment } = b as Body;
  return (
    Array.isArray(items) &&
    items.length > 0 &&
    items.length <= 30 &&
    items.every(
      (i) =>
        typeof i?.slug === "string" &&
        [1, 2, 4].includes(i.serves) &&
        Number.isInteger(i.qty) &&
        i.qty >= 1 &&
        i.qty <= 20,
    ) &&
    !!address &&
    typeof address === "object" &&
    (payment === "upi" || payment === "cod")
  );
}

/** Place an order. Prices and stock are checked by place_order() in the database. */
export async function POST(req: Request) {
  const token = bearerToken(req);
  if (!token) return json({ error: "NOT_SIGNED_IN" }, 401);

  const body = await req.json().catch(() => null);
  if (!isBody(body)) return json({ error: "INVALID_REQUEST" }, 400);
  if (body.payment === "upi" && !razorpayConfigured()) return json({ error: "UPI_UNAVAILABLE" }, 503);

  const { data: order, error } = await supabaseAsUser(token).rpc("place_order", {
    items: body.items.map(({ slug, serves, qty }) => ({ slug, serves, qty })),
    p_address: body.address,
    p_payment: body.payment,
  });
  if (error) {
    const status = error.code === "PGRST301" || error.message.includes("JWT") ? 401 : 400;
    return json({ error: status === 401 ? "NOT_SIGNED_IN" : dbErrorCode(error.message).code, detail: dbErrorCode(error.message).detail }, status);
  }

  if (body.payment === "cod") return json({ orderId: order.id });

  // UPI: the order exists now; if Razorpay fails the customer can retry from the order page.
  try {
    const rp = await createRazorpayOrder({
      amount: order.total,
      receipt: `MK${order.order_no}`,
      notes: { order_id: order.id },
    });
    const { error: attemptErr } = await supabaseAdmin()
      .from("payment_attempts")
      .insert({ razorpay_order_id: rp.id, order_id: order.id });
    if (attemptErr) throw attemptErr;
    return json({ orderId: order.id, payment: paymentRequest(rp) });
  } catch (e) {
    console.error("Razorpay init failed for order", order.id, e);
    return json({ orderId: order.id, error: "PAYMENT_INIT_FAILED" }, 502);
  }
}
