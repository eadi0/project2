import { startRazorpayPayment } from "@/lib/server/payments";
import { razorpayConfigured } from "@/lib/server/razorpay";
import { bearerToken, dbErrorCode, json, supabaseAsUser } from "@/lib/server/supabase";

type Body = {
  plan: string;
  kits: string[];
  deliveryDay: number;
  address: Record<string, unknown>;
  payment: "upi" | "cod";
};

function isBody(b: unknown): b is Body {
  if (!b || typeof b !== "object") return false;
  const { plan, kits, deliveryDay, address, payment } = b as Body;
  return (
    typeof plan === "string" &&
    Array.isArray(kits) &&
    kits.length <= 7 &&
    kits.every((k) => typeof k === "string") &&
    Number.isInteger(deliveryDay) &&
    !!address &&
    typeof address === "object" &&
    (payment === "upi" || payment === "cod")
  );
}

/** Starts a student box. create_subscription() also creates the first week's order. */
export async function POST(req: Request) {
  const token = bearerToken(req);
  if (!token) return json({ error: "NOT_SIGNED_IN" }, 401);

  const body = await req.json().catch(() => null);
  if (!isBody(body)) return json({ error: "INVALID_REQUEST" }, 400);
  if (body.payment === "upi" && !razorpayConfigured()) return json({ error: "UPI_UNAVAILABLE" }, 503);

  const { data: order, error } = await supabaseAsUser(token).rpc("create_subscription", {
    p_plan: body.plan,
    p_kits: body.kits,
    p_day: body.deliveryDay,
    p_address: body.address,
    p_payment: body.payment,
  });
  if (error) {
    if (error.code === "PGRST301" || error.message.includes("JWT")) return json({ error: "NOT_SIGNED_IN" }, 401);
    const { code, detail } = dbErrorCode(error.message);
    return json({ error: code, detail }, 400);
  }

  if (body.payment === "cod") return json({ orderId: order.id });
  try {
    return json({ orderId: order.id, payment: await startRazorpayPayment(order) });
  } catch (e) {
    console.error("Razorpay init failed for box order", order.id, e);
    return json({ orderId: order.id, error: "PAYMENT_INIT_FAILED" }, 502);
  }
}
