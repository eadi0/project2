import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";
import type { Address, Order, OrderStatus } from "../orders";
import type { Serves } from "../types";
import { BackendError, type AppUser, type Backend } from "./types";

let client: SupabaseClient | null = null;
function sb(): SupabaseClient {
  client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  return client;
}

function toUser(s: Session | null): AppUser | null {
  // Supabase stores phones as "919876543210"
  return s ? { id: s.user.id, phone: (s.user.phone ?? "").replace(/^\+?91/, "") } : null;
}

async function token(): Promise<string> {
  const { data } = await sb().auth.getSession();
  if (!data.session) throw new BackendError("NOT_SIGNED_IN");
  return data.session.access_token;
}

async function api<T>(path: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${await token()}` },
      body: JSON.stringify(body),
    });
  } catch {
    throw new BackendError("NETWORK");
  }
  const data = await res.json().catch(() => ({}));
  // a placed order whose payment could not start still returns its id
  if (!res.ok && !data.orderId) throw new BackendError(data.error ?? "UNKNOWN", data.detail);
  return data as T;
}

const ORDER_COLUMNS =
  "id,order_no,status,payment_method,payment_status,subtotal,delivery_fee,total,address,created_at," +
  "order_items(slug,name_en,name_hi,serves,qty,unit_price),order_events(status,note,created_at)";

type OrderRow = {
  id: string;
  order_no: number;
  status: OrderStatus;
  payment_method: Order["paymentMethod"];
  payment_status: Order["paymentStatus"];
  subtotal: number;
  delivery_fee: number;
  total: number;
  address: Address;
  created_at: string;
  order_items: { slug: string; name_en: string; name_hi: string; serves: Serves; qty: number; unit_price: number }[];
  order_events: { status: OrderStatus; note: string | null; created_at: string }[];
};

function toOrder(r: OrderRow): Order {
  return {
    id: r.id,
    orderNo: r.order_no,
    status: r.status,
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    subtotal: r.subtotal,
    deliveryFee: r.delivery_fee,
    total: r.total,
    address: r.address,
    createdAt: r.created_at,
    items: r.order_items.map((i) => ({
      slug: i.slug,
      name: { en: i.name_en, hi: i.name_hi },
      serves: i.serves,
      qty: i.qty,
      unitPrice: i.unit_price,
    })),
    events: r.order_events
      .map((e) => ({ status: e.status, note: e.note, createdAt: e.created_at }))
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
}

export const liveBackend: Backend = {
  mode: "live",
  upiEnabled: Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID),

  async getUser() {
    const { data } = await sb().auth.getSession();
    return toUser(data.session);
  },
  onAuthChange(cb) {
    const { data } = sb().auth.onAuthStateChange((_e, s) => cb(toUser(s)));
    return () => data.subscription.unsubscribe();
  },
  async sendOtp(phone) {
    const { error } = await sb().auth.signInWithOtp({ phone: `+91${phone}` });
    if (error) throw new BackendError(error.status === 429 ? "OTP_RATE_LIMIT" : "OTP_SEND_FAILED");
  },
  async verifyOtp(phone, code) {
    const { data, error } = await sb().auth.verifyOtp({ phone: `+91${phone}`, token: code, type: "sms" });
    if (error || !data.session) throw new BackendError("OTP_INVALID");
    return toUser(data.session)!;
  },
  async signOut() {
    await sb().auth.signOut();
  },

  async listAddresses() {
    const user = await this.getUser();
    if (!user) return [];
    const { data, error } = await sb()
      .from("addresses")
      .select("id,label,name,phone,line1,line2,city,pincode")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    if (error) throw new BackendError("NETWORK");
    return data as Address[];
  },
  async saveAddress(a) {
    const user = await this.getUser();
    if (!user) throw new BackendError("NOT_SIGNED_IN");
    const { id: _id, ...fields } = a;
    const { data, error } = await sb()
      .from("addresses")
      .insert({ ...fields, user_id: user.id })
      .select("id,label,name,phone,line1,line2,city,pincode")
      .single();
    if (error) throw new BackendError("NETWORK");
    return data as Address;
  },

  placeOrder({ items, address, payment }) {
    const { id: _id, ...addr } = address;
    return api("/api/orders", { items, address: addr, payment });
  },
  async confirmPayment(_orderId, result) {
    if ("demo" in result) return;
    const res = await fetch("/api/payments/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(result),
    }).catch(() => null);
    // if this fails the webhook still marks the order paid
    if (!res?.ok) throw new BackendError("PAYMENT_VERIFY_FAILED");
  },
  async failPayment() {
    /* reported by the Razorpay webhook */
  },
  async retryPayment(orderId) {
    const { payment } = await api<{ payment: Awaited<ReturnType<Backend["retryPayment"]>> }>("/api/payments/retry", {
      orderId,
    });
    return payment;
  },

  async listOrders() {
    const user = await this.getUser();
    if (!user) return [];
    const { data, error } = await sb()
      .from("orders")
      .select(ORDER_COLUMNS)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw new BackendError("NETWORK");
    return (data as unknown as OrderRow[]).map(toOrder);
  },
  async getOrder(id) {
    if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
    const { data, error } = await sb().from("orders").select(ORDER_COLUMNS).eq("id", id).maybeSingle();
    if (error) throw new BackendError("NETWORK");
    return data ? toOrder(data as unknown as OrderRow) : null;
  },
  async cancelOrder(id) {
    const { error } = await sb().rpc("cancel_my_order", { p_order: id });
    if (error) throw new BackendError(error.message.startsWith("CANNOT_CANCEL") ? "CANNOT_CANCEL" : "UNKNOWN");
  },
};
