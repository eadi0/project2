import { createClient, type Session, type SupabaseClient, type SupabaseClientOptions } from "@supabase/supabase-js";
import type { Address, BoxStatus, Order, OrderStatus, Subscription } from "../orders";
import type { Serves } from "../types";
import { BackendError, type AppUser, type Backend } from "./types";

type LiveConfig = {
  supabaseUrl?: string;
  anonKey?: string;
  /** where /api/* lives: "" on the website, the site's URL in the mobile app */
  apiBase: string;
  upiEnabled: boolean;
  auth?: SupabaseClientOptions<"public">["auth"];
};

let config: LiveConfig = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  apiBase: "",
  upiEnabled: Boolean(process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID),
};

/** The mobile app points the live backend at its own keys and the website's API. */
export function configureLive(c: Partial<LiveConfig>) {
  config = { ...config, ...c };
  client = null;
}

let client: SupabaseClient | null = null;
export function sb(): SupabaseClient {
  client ??= createClient(config.supabaseUrl!, config.anonKey!, config.auth ? { auth: config.auth } : undefined);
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
    res = await fetch(config.apiBase + path, {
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

export const ORDER_COLUMNS =
  "id,order_no,status,payment_method,payment_status,subtotal,discount,delivery_fee,total,address,created_at,subscription_id,deliver_on," +
  "order_items(slug,name_en,name_hi,serves,qty,unit_price),order_events(status,note,created_at)";

export type OrderRow = {
  id: string;
  order_no: number;
  status: OrderStatus;
  payment_method: Order["paymentMethod"];
  payment_status: Order["paymentStatus"];
  subtotal: number;
  discount: number;
  delivery_fee: number;
  total: number;
  address: Address;
  created_at: string;
  subscription_id: string | null;
  deliver_on: string | null;
  order_items: { slug: string; name_en: string; name_hi: string; serves: Serves; qty: number; unit_price: number }[];
  order_events: { status: OrderStatus; note: string | null; created_at: string }[];
};

export function toOrder(r: OrderRow): Order {
  return {
    id: r.id,
    orderNo: r.order_no,
    status: r.status,
    paymentMethod: r.payment_method,
    paymentStatus: r.payment_status,
    subtotal: r.subtotal,
    discount: r.discount,
    deliveryFee: r.delivery_fee,
    total: r.total,
    address: r.address,
    createdAt: r.created_at,
    subscriptionId: r.subscription_id,
    deliverOn: r.deliver_on,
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

/** Runs a box function as the signed-in user; maps its error code. */
async function boxRpc(fn: string, args?: Record<string, unknown>) {
  const { error } = await sb().rpc(fn, args);
  if (error) {
    const code = error.message.split(":")[0];
    throw new BackendError(/^[A-Z_]+$/.test(code) ? code : "UNKNOWN");
  }
}

type SubRow = {
  id: string;
  status: BoxStatus;
  payment_method: Subscription["paymentMethod"];
  delivery_day: number;
  next_delivery_on: string;
  address: Address;
  subscription_plans: { slug: string };
  subscription_items: { products: { slug: string } }[];
};

export const liveBackend: Backend = {
  mode: "live",
  get upiEnabled() {
    return config.upiEnabled;
  },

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
  async deleteAccount() {
    await api("/api/account/delete", {});
    // the login no longer exists on the server: just forget it here
    await sb().auth.signOut({ scope: "local" });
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
    const res = await fetch(config.apiBase + "/api/payments/verify", {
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

  async getSubscription() {
    const user = await this.getUser();
    if (!user) return null;
    const { data, error } = await sb()
      .from("subscriptions")
      .select(
        "id,status,payment_method,delivery_day,next_delivery_on,address,subscription_plans(slug),subscription_items(products(slug))",
      )
      .eq("user_id", user.id)
      .neq("status", "cancelled")
      .maybeSingle();
    if (error) throw new BackendError("NETWORK");
    if (!data) return null;
    const row = data as unknown as SubRow;
    const { data: orders, error: ordersErr } = await sb()
      .from("orders")
      .select("id,order_no,status,payment_status,total,deliver_on")
      .eq("subscription_id", row.id)
      .order("deliver_on", { ascending: false })
      .limit(12);
    if (ordersErr) throw new BackendError("NETWORK");
    return {
      id: row.id,
      planSlug: row.subscription_plans.slug,
      status: row.status,
      paymentMethod: row.payment_method,
      deliveryDay: row.delivery_day,
      nextDeliveryOn: row.next_delivery_on,
      address: row.address,
      kitSlugs: row.subscription_items.map((i) => i.products.slug),
      orders: orders.map((o) => ({
        id: o.id,
        orderNo: o.order_no,
        status: o.status,
        paymentStatus: o.payment_status,
        total: o.total,
        deliverOn: o.deliver_on,
      })),
    };
  },
  createSubscription({ plan, kits, deliveryDay, address, payment }) {
    const { id: _id, ...addr } = address;
    return api("/api/subscriptions", { plan: plan.slug, kits, deliveryDay, address: addr, payment });
  },
  updateBoxKits: (kits) => boxRpc("update_box_kits", { p_kits: kits }),
  skipNextBox: () => boxRpc("skip_next_box"),
  pauseBox: () => boxRpc("pause_box"),
  resumeBox: () => boxRpc("resume_box"),
  cancelBox: () => boxRpc("cancel_box"),
};
