import type { Bi, Serves } from "./types";

export type PaymentMethod = "upi" | "cod";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type OrderStatus = "placed" | "confirmed" | "packed" | "shipped" | "out_for_delivery" | "delivered" | "cancelled";

/** The happy path shown on the tracking timeline. */
export const TRACK_STEPS: OrderStatus[] = ["placed", "confirmed", "packed", "shipped", "out_for_delivery", "delivered"];

export const COD_LIMIT = 100000; // paise, also enforced in place_order()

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
  deliveryFee: number;
  total: number;
  address: Address;
  createdAt: string;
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
