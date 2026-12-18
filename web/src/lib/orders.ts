import type { Bi, Serves } from "./types";

export type PaymentMethod = "upi" | "cod";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type OrderStatus = "placed" | "confirmed" | "packed" | "shipped" | "out_for_delivery" | "delivered" | "cancelled";

/** The happy path shown on the tracking timeline. */
export const TRACK_STEPS: OrderStatus[] = ["placed", "confirmed", "packed", "shipped", "out_for_delivery", "delivered"];

export const COD_LIMIT = 100000; // paise, also enforced in place_order()
export const FREE_DELIVERY_ABOVE = 19900; // paise, also in place_order()
export const DELIVERY_FEE = 2900; // paise, also in place_order()

export type Address = {
  id?: string;
  label: "Hostel" | "PG" | "Home";
  name: string;
  phone: string; // 10 digits, no +91
  line1: string;
  line2?: string | null;
  city: string;
  pincode: string;
};

export type OrderItem = { slug: string; name: Bi; serves: Serves; qty: number; unitPrice: number };
export type OrderEvent = { status: OrderStatus; note: string | null; createdAt: string };

export type Order = {
  id: string;
  orderNo: number;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  address: Address;
  createdAt: string;
  /** set for student box orders */
  subscriptionId: string | null;
  deliverOn: string | null; // YYYY-MM-DD
  items: OrderItem[];
  events: OrderEvent[];
};

export type PaymentRequest =
  | { kind: "razorpay"; keyId: string; razorpayOrderId: string; amount: number }
  | { kind: "demo"; amount: number };

export type RazorpaySuccess = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

export function canPayNow(o: Order) {
  return o.paymentMethod === "upi" && o.paymentStatus !== "paid" && o.status === "placed";
}

export function canCancel(o: Order) {
  return (o.status === "placed" || o.status === "confirmed") && o.paymentStatus !== "paid";
}

export const PHONE_RE = /^[6-9]\d{9}$/;
export const PINCODE_RE = /^[1-9]\d{5}$/;

export function validateAddress(a: Address): (keyof Address)[] {
  const bad: (keyof Address)[] = [];
  if (!a.name.trim()) bad.push("name");
  if (!PHONE_RE.test(a.phone)) bad.push("phone");
  if (!a.line1.trim()) bad.push("line1");
  if (!a.city.trim()) bad.push("city");
  if (!PINCODE_RE.test(a.pincode)) bad.push("pincode");
  return bad;
}

// ─── Student box ─────────────────────────────────────────────────────────

export type BoxStatus = "active" | "paused" | "cancelled";

export type BoxOrderSummary = Pick<Order, "id" | "orderNo" | "status" | "paymentStatus" | "total" | "deliverOn">;

export type Subscription = {
  id: string;
  planSlug: string;
  status: BoxStatus;
  paymentMethod: PaymentMethod;
  deliveryDay: number; // ISO weekday, 1 = Monday
  nextDeliveryOn: string; // next week not yet ordered, YYYY-MM-DD
  address: Address;
  kitSlugs: string[];
  orders: BoxOrderSummary[]; // newest first
};

/** Same rounding as box_total() in SQL: discount, then down to whole rupees. */
export function boxTotal(subtotal: number, discountPct: number) {
  return Math.floor((subtotal * (100 - discountPct)) / 10000) * 100;
}

/** Delivery days offered to customers (ISO weekday). */
export const DELIVERY_DAYS = [1, 3, 5, 6] as const; // Mon, Wed, Fri, Sat: keep in sync with create_subscription in schema.sql

/** Mirrors next_delivery_date() in SQL: the first such weekday at least 2 days away. */
export function nextDeliveryDate(isoDay: number, from = new Date()): string {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 2);
  while (((d.getDay() + 6) % 7) + 1 !== isoDay) d.setDate(d.getDate() + 1);
  return toIsoDate(d);
}

export function toIsoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function addDays(isoDate: string, days: number) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return toIsoDate(new Date(y, m - 1, d + days));
}

/** A box order that still needs paying: pay by the day before delivery. */
export function boxPayBy(o: Pick<Order, "deliverOn">) {
  return o.deliverOn ? addDays(o.deliverOn, -1) : null;
}
