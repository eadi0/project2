import { DELIVERY_FEE, FREE_DELIVERY_ABOVE } from "../cart";
import { COD_LIMIT, validateAddress, type Address, type Order, type OrderStatus } from "../orders";
import type { Kit } from "../types";
import { BackendError, type AppUser, type Backend } from "./types";

/**
 * Demo mode: runs when Supabase isn't configured, so the whole flow can be
 * shown without any accounts. Data lives in this browser only. OTP is 123456.
 * Mirrors the rules in place_order() (prices from the catalog, COD limit, delivery fee).
 */
export const DEMO_OTP = "123456";
const KEY = "mk-demo-v1";

type DemoOrder = Order & { userId: string };
type Store = { user: AppUser | null; addresses: (Address & { userId: string })[]; orders: DemoOrder[] };

function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* start fresh */
  }
  return { user: null, addresses: [], orders: [] };
}

function save(s: Store) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

const listeners = new Set<(u: AppUser | null) => void>();
const emit = (u: AppUser | null) => listeners.forEach((cb) => cb(u));
const now = () => new Date().toISOString();
const wait = (ms = 300) => new Promise((r) => setTimeout(r, ms));

function requireUser(s: Store): AppUser {
  if (!s.user) throw new BackendError("NOT_SIGNED_IN");
  return s.user;
}

function updateOrder(id: string, fn: (o: Order) => void) {
  const s = load();
  const o = s.orders.find((x) => x.id === id && x.userId === s.user?.id);
  if (!o) throw new BackendError("NOT_FOUND");
  fn(o);
  save(s);
}

function setStatus(o: Order, status: OrderStatus) {
  o.status = status;
  o.events.push({ status, note: null, createdAt: now() });
}

export const demoBackend: Backend = {
  mode: "demo",
  upiEnabled: true,

  async getUser() {
    return load().user;
  },
  onAuthChange(cb) {
    listeners.add(cb);
    return () => listeners.delete(cb);
  },
  async sendOtp() {
    await wait();
  },
  async verifyOtp(phone, code) {
    await wait();
    if (code !== DEMO_OTP) throw new BackendError("OTP_INVALID");
    const s = load();
    s.user = { id: `demo-${phone}`, phone };
    save(s);
    emit(s.user);
    return s.user;
  },
  async signOut() {
    const s = load();
    s.user = null;
    save(s);
    emit(null);
  },

  async listAddresses() {
    const s = load();
    return s.addresses.filter((a) => a.userId === s.user?.id);
  },
  async saveAddress(a) {
    const s = load();
    const user = requireUser(s);
    const saved = { ...a, id: crypto.randomUUID(), userId: user.id };
    s.addresses.unshift(saved);
    save(s);
    return saved;
  },

  async placeOrder({ items, address, payment }) {
    await wait(500);
    const s = load();
    const user = requireUser(s);
    if (items.length === 0) throw new BackendError("EMPTY_CART");
    if (validateAddress(address).length) throw new BackendError("INVALID_ADDRESS");

    const kits = (await import("@/data/kits.json")).default as Kit[];
    const lines = items.map((l) => {
      const kit = kits.find((k) => k.slug === l.slug);
      const v = kit?.variants.find((x) => x.serves === l.serves);
      if (!kit || !v) throw new BackendError("ITEM_UNAVAILABLE");
      return { slug: kit.slug, name: kit.name, serves: v.serves, qty: l.qty, unitPrice: v.price };
    });
    const subtotal = lines.reduce((n, l) => n + l.unitPrice * l.qty, 0);
    const deliveryFee = subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
    if (payment === "cod" && subtotal + deliveryFee > COD_LIMIT) throw new BackendError("COD_LIMIT");

    const { id: _id, ...addr } = address;
    const order: DemoOrder = {
      userId: user.id,
      id: crypto.randomUUID(),
      orderNo: 10001 + s.orders.length,
      status: "placed",
      paymentMethod: payment,
      paymentStatus: "pending",
      subtotal,
      deliveryFee,
      total: subtotal + deliveryFee,
      address: addr,
      createdAt: now(),
      items: lines,
      events: [{ status: "placed", note: null, createdAt: now() }],
    };
    s.orders.unshift(order);
    save(s);
    return {
      orderId: order.id,
      payment: payment === "upi" ? { kind: "demo", amount: order.total } : undefined,
    };
  },
  async confirmPayment(orderId) {
    await wait();
    updateOrder(orderId, (o) => {
      o.paymentStatus = "paid";
      if (o.status === "placed") setStatus(o, "confirmed");
    });
  },
  async failPayment(orderId) {
    updateOrder(orderId, (o) => {
      if (o.paymentStatus === "pending") o.paymentStatus = "failed";
    });
  },
  async retryPayment(orderId) {
    const s = load();
    const o = s.orders.find((x) => x.id === orderId && x.userId === s.user?.id);
    if (!o) throw new BackendError("NOT_FOUND");
    return { kind: "demo", amount: o.total };
  },

  async listOrders() {
    const s = load();
    return s.orders.filter((o) => o.userId === s.user?.id);
  },
  async getOrder(id) {
    const s = load();
    return s.orders.find((o) => o.id === id && o.userId === s.user?.id) ?? null;
  },
  async cancelOrder(id) {
    updateOrder(id, (o) => {
      if (!["placed", "confirmed"].includes(o.status) || o.paymentStatus === "paid") {
        throw new BackendError("CANNOT_CANCEL");
      }
      setStatus(o, "cancelled");
    });
  },
};
