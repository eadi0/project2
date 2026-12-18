import { DELIVERY_FEE, FREE_DELIVERY_ABOVE } from "../cart";
import {
  addDays,
  boxTotal,
  COD_LIMIT,
  DELIVERY_DAYS,
  nextDeliveryDate,
  validateAddress,
  type Address,
  type Order,
  type OrderStatus,
  type Subscription,
} from "../orders";
import type { AdminKit } from "../admin/types";
import type { Kit, Plan } from "../types";
import { BackendError, type AppUser, type Backend } from "./types";

/**
 * Demo mode: runs when Supabase isn't configured, so the whole flow can be
 * shown without any accounts. Data lives in this browser only. OTP is 123456.
 * Mirrors the rules in place_order() (prices from the catalog, COD limit, delivery fee).
 */
export const DEMO_OTP = "123456";
const KEY = "mk-demo-v1";

/** in demo mode this phone number logs in as the shop admin */
export const DEMO_ADMIN_PHONE = "9000000000";
const START_STOCK = 100;

export type DemoOrder = Order & { userId: string };
export type DemoSub = Omit<Subscription, "orders"> & { userId: string; plan: Plan };
export type Store = {
  user: AppUser | null;
  addresses: (Address & { userId: string })[];
  orders: DemoOrder[];
  subs?: DemoSub[];
  /** packets left per SKU; missing means START_STOCK */
  stock?: Record<string, number>;
  /** admin's product edits (the shop pages keep reading kits.json) */
  catalog?: AdminKit[];
};

export const skuFor = (slug: string, serves: number) => `${slug}-${serves}p`;
export const stockOf = (s: Store, sku: string) => s.stock?.[sku] ?? START_STOCK;
export function putStock(s: Store, sku: string, n: number) {
  s.stock = { ...s.stock, [sku]: n };
}
/** mirrors restock_order() */
export function restock(s: Store, o: Order) {
  for (const i of o.items) putStock(s, skuFor(i.slug, i.serves), stockOf(s, skuFor(i.slug, i.serves)) + i.qty);
}

export function load(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* start fresh */
  }
  return { user: null, addresses: [], orders: [] };
}

export function save(s: Store) {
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

export async function loadKits() {
  return (await import("@/data/kits.json")).default as Kit[];
}

/** mirrors create_box_order(): one week of a box as an order, discount applied, free delivery */
export function makeBoxOrder(s: Store, sub: DemoSub, kits: Kit[], deliverOn: string): DemoOrder {
  const items = sub.kitSlugs.flatMap((slug) => {
    const kit = kits.find((k) => k.slug === slug);
    const v = kit?.variants.find((x) => x.serves === sub.plan.serves);
    if (!kit || !v || stockOf(s, skuFor(slug, v.serves)) < 1) return [];
    putStock(s, skuFor(slug, v.serves), stockOf(s, skuFor(slug, v.serves)) - 1);
    return [{ slug, name: kit.name, serves: v.serves, qty: 1, unitPrice: v.price }];
  });
  const subtotal = items.reduce((n, i) => n + i.unitPrice, 0);
  const total = boxTotal(subtotal, sub.plan.discountPct);
  const order: DemoOrder = {
    userId: sub.userId,
    id: crypto.randomUUID(),
    orderNo: 10001 + s.orders.length,
    status: "placed",
    paymentMethod: sub.paymentMethod,
    paymentStatus: "pending",
    subtotal,
    discount: subtotal - total,
    deliveryFee: 0,
    total,
    address: sub.address,
    createdAt: now(),
    subscriptionId: sub.id,
    deliverOn,
    items,
    events: [{ status: "placed", note: null, createdAt: now() }],
  };
  s.orders.unshift(order);
  return order;
}

function liveSub(s: Store): DemoSub {
  const sub = s.subs?.find((x) => x.userId === s.user?.id && x.status !== "cancelled");
  if (!sub) throw new BackendError("NO_SUBSCRIPTION");
  return sub;
}

function changeSub(fn: (sub: DemoSub) => void) {
  const s = load();
  fn(liveSub(s));
  save(s);
}

export function setStatus(o: Order, status: OrderStatus) {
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
  async deleteAccount() {
    await wait();
    const s = load();
    const id = s.user?.id;
    if (!id) throw new BackendError("NOT_SIGNED_IN");
    if (s.user?.phone === DEMO_ADMIN_PHONE) throw new BackendError("ADMIN_ACCOUNT");
    // mirrors delete_my_account()
    const mine = s.orders.filter((o) => o.userId === id);
    if (mine.some((o) => !["delivered", "cancelled"].includes(o.status) || (o.status === "cancelled" && o.paymentStatus === "paid")))
      throw new BackendError("OPEN_ORDERS");
    const strip = (a: Address) => ({ city: a.city, pincode: a.pincode }) as Address;
    for (const o of mine) Object.assign(o, { userId: "deleted", address: strip(o.address) });
    for (const sub of s.subs ?? [])
      if (sub.userId === id) Object.assign(sub, { userId: "deleted", status: "cancelled", address: strip(sub.address) });
    s.addresses = s.addresses.filter((a) => a.userId !== id);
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

    const kits = await loadKits();
    const lines = items.map((l) => {
      const kit = kits.find((k) => k.slug === l.slug);
      const v = kit?.variants.find((x) => x.serves === l.serves);
      if (!kit || !v) throw new BackendError("ITEM_UNAVAILABLE");
      return { slug: kit.slug, name: kit.name, serves: v.serves, qty: l.qty, unitPrice: v.price };
    });
    const subtotal = lines.reduce((n, l) => n + l.unitPrice * l.qty, 0);
    const deliveryFee = subtotal >= FREE_DELIVERY_ABOVE ? 0 : DELIVERY_FEE;
    const wanted = new Map<string, number>();
    for (const l of lines) wanted.set(skuFor(l.slug, l.serves), (wanted.get(skuFor(l.slug, l.serves)) ?? 0) + l.qty);
    for (const l of lines) {
      if (stockOf(s, skuFor(l.slug, l.serves)) < wanted.get(skuFor(l.slug, l.serves))!) {
        throw new BackendError("OUT_OF_STOCK", l.name.en);
      }
    }
    if (payment === "cod" && subtotal + deliveryFee > COD_LIMIT) throw new BackendError("COD_LIMIT");
    for (const [sku, qty] of wanted) putStock(s, sku, stockOf(s, sku) - qty);

    const { id: _id, ...addr } = address;
    const order: DemoOrder = {
      userId: user.id,
      id: crypto.randomUUID(),
      orderNo: 10001 + s.orders.length,
      status: "placed",
      paymentMethod: payment,
      paymentStatus: "pending",
      subtotal,
      discount: 0,
      deliveryFee,
      total: subtotal + deliveryFee,
      address: addr,
      createdAt: now(),
      subscriptionId: null,
      deliverOn: null,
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
    const s = load();
    const o = s.orders.find((x) => x.id === id && x.userId === s.user?.id);
    if (!o) throw new BackendError("NOT_FOUND");
    if (!["placed", "confirmed"].includes(o.status) || o.paymentStatus === "paid") {
      throw new BackendError("CANNOT_CANCEL");
    }
    setStatus(o, "cancelled");
    restock(s, o);
    save(s);
  },

  async getSubscription() {
    const s = load();
    const sub = s.subs?.find((x) => x.userId === s.user?.id && x.status !== "cancelled");
    if (!sub) return null;
    const { userId: _u, plan: _p, ...rest } = sub;
    return {
      ...rest,
      orders: s.orders
        .filter((o) => o.subscriptionId === sub.id)
        .map(({ id, orderNo, status, paymentStatus, total, deliverOn }) => ({ id, orderNo, status, paymentStatus, total, deliverOn })),
    };
  },
  async createSubscription({ plan, kits, deliveryDay, address, payment }) {
    await wait(500);
    const s = load();
    const user = requireUser(s);
    if (new Set(kits).size !== plan.kitsPerWeek || kits.length !== plan.kitsPerWeek) throw new BackendError("KIT_COUNT");
    if (!(DELIVERY_DAYS as readonly number[]).includes(deliveryDay)) throw new BackendError("INVALID_DAY");
    if (validateAddress(address).length) throw new BackendError("INVALID_ADDRESS");
    if (s.subs?.some((x) => x.userId === user.id && x.status !== "cancelled")) throw new BackendError("ALREADY_SUBSCRIBED");

    const first = nextDeliveryDate(deliveryDay);
    const { id: _id, ...addr } = address;
    const sub: DemoSub = {
      id: crypto.randomUUID(),
      userId: user.id,
      plan,
      planSlug: plan.slug,
      status: "active",
      paymentMethod: payment,
      deliveryDay,
      nextDeliveryOn: addDays(first, 7),
      address: addr,
      kitSlugs: kits,
    };
    s.subs = [...(s.subs ?? []), sub];
    const order = makeBoxOrder(s, sub, await loadKits(), first);
    save(s);
    return { orderId: order.id, payment: payment === "upi" ? { kind: "demo", amount: order.total } : undefined };
  },
  async updateBoxKits(kits) {
    changeSub((sub) => {
      if (new Set(kits).size !== sub.plan.kitsPerWeek || kits.length !== sub.plan.kitsPerWeek) {
        throw new BackendError("KIT_COUNT");
      }
      sub.kitSlugs = kits;
    });
  },
  async skipNextBox() {
    changeSub((sub) => {
      if (sub.status !== "active") throw new BackendError("NOT_ACTIVE");
      sub.nextDeliveryOn = addDays(sub.nextDeliveryOn, 7);
    });
  },
  async pauseBox() {
    changeSub((sub) => (sub.status = "paused"));
  },
  async resumeBox() {
    changeSub((sub) => {
      sub.status = "active";
      const soonest = nextDeliveryDate(sub.deliveryDay);
      if (sub.nextDeliveryOn < soonest) sub.nextDeliveryOn = soonest;
    });
  },
  async cancelBox() {
    changeSub((sub) => (sub.status = "cancelled"));
  },
  async simulateNextWeek() {
    const s = load();
    const sub = liveSub(s);
    if (sub.status !== "active") throw new BackendError("NOT_ACTIVE");
    const o = makeBoxOrder(s, sub, await loadKits(), sub.nextDeliveryOn);
    if (o.items.length === 0) s.orders.shift(); // every kit out of stock: no box that week
    sub.nextDeliveryOn = addDays(sub.nextDeliveryOn, 7);
    save(s);
  },
};
