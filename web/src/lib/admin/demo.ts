import { BackendError } from "../backend/types";
import {
  DEMO_ADMIN_PHONE,
  load,
  loadKits,
  makeBoxOrder,
  putStock,
  restock,
  save,
  setStatus,
  skuFor,
  stockOf,
  type Store,
} from "../backend/demo";
import { addDays, nextDeliveryDate, toIsoDate } from "../orders";
import { FILTER_STATUSES, LOW_STOCK, ORDER_FLOW, type AdminBackend, type AdminKit } from "./types";

/** Demo admin: log in with 9000000000 / OTP 123456. Same rules as the admin_* SQL functions. */
function admin(): Store {
  const s = load();
  if (s.user?.phone !== DEMO_ADMIN_PHONE) throw new BackendError("NOT_ADMIN");
  return s;
}

async function catalog(s: Store): Promise<AdminKit[]> {
  if (s.catalog) return s.catalog;
  const kits = await loadKits();
  return kits.map((k) => ({
    ...k,
    active: true,
    variants: k.variants.map((v) => ({ ...v, sku: skuFor(k.slug, v.serves), stock: 0 })),
  }));
}

function withStock(s: Store, kits: AdminKit[]): AdminKit[] {
  return kits.map((k) => ({ ...k, variants: k.variants.map((v) => ({ ...v, stock: stockOf(s, v.sku) })) }));
}

const today = () => toIsoDate(new Date());

function validate(k: AdminKit) {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(k.slug) || k.slug.length > 60) throw new BackendError("INVALID_PRODUCT", "slug");
  if (!k.name.en.trim() || !k.name.hi.trim()) throw new BackendError("INVALID_PRODUCT", "name");
  if (!(k.cookMinutes >= 1 && k.cookMinutes <= 240)) throw new BackendError("INVALID_PRODUCT", "cookMinutes");
  if (!/^#[0-9A-Fa-f]{6}$/.test(k.color)) throw new BackendError("INVALID_PRODUCT", "color");
  if (k.videoUrl && !k.videoUrl.startsWith("https://")) throw new BackendError("INVALID_PRODUCT", "videoUrl");
  if (k.imageUrl && !k.imageUrl.startsWith("https://")) throw new BackendError("INVALID_PRODUCT", "imageUrl");
  const sizes = k.variants.map((v) => v.serves);
  if (!sizes.length || new Set(sizes).size !== sizes.length || k.variants.some((v) => !(v.price > 0) || v.mrp < v.price)) {
    throw new BackendError("INVALID_PRODUCT", "price");
  }
}

export const demoAdmin: AdminBackend = {
  async isAdmin() {
    return load().user?.phone === DEMO_ADMIN_PHONE;
  },

  async dashboard() {
    const s = admin();
    const kits = withStock(s, await catalog(s));
    const live = s.orders.filter((o) => o.status !== "cancelled");
    const counted = live.filter((o) => o.paymentStatus === "paid" || o.paymentMethod === "cod");
    const t = today();
    const weekAgo = addDays(t, -6);
    const packing = new Map<string, { sku: string; name: AdminKit["name"]; serves: 1 | 2 | 4; qty: number }>();
    for (const o of s.orders) {
      if (o.status !== "confirmed" || (o.deliverOn && o.deliverOn > addDays(t, 2))) continue;
      for (const i of o.items) {
        const sku = skuFor(i.slug, i.serves);
        const line = packing.get(sku) ?? { sku, name: i.name, serves: i.serves, qty: 0 };
        line.qty += i.qty;
        packing.set(sku, line);
      }
    }
    return {
      todayOrders: live.filter((o) => toIsoDate(new Date(o.createdAt)) === t).length,
      todayRevenue: counted.filter((o) => toIsoDate(new Date(o.createdAt)) === t).reduce((n, o) => n + o.total, 0),
      weekRevenue: counted.filter((o) => toIsoDate(new Date(o.createdAt)) >= weekAgo).reduce((n, o) => n + o.total, 0),
      toConfirm: s.orders.filter((o) => o.status === "placed" && (o.paymentMethod === "cod" || o.paymentStatus === "paid")).length,
      awaitingPayment: s.orders.filter((o) => o.status === "placed" && o.paymentMethod === "upi" && o.paymentStatus !== "paid").length,
      toPack: s.orders.filter((o) => o.status === "confirmed").length,
      toShip: s.orders.filter((o) => o.status === "packed").length,
      onTheWay: s.orders.filter((o) => o.status === "shipped" || o.status === "out_for_delivery").length,
      refundsDue: s.orders.filter((o) => o.status === "cancelled" && o.paymentStatus === "paid").length,
      activeBoxes: (s.subs ?? []).filter((x) => x.status === "active").length,
      pausedBoxes: (s.subs ?? []).filter((x) => x.status === "paused").length,
      lowStock: kits
        .filter((k) => k.active)
        .flatMap((k) => k.variants.map((v) => ({ sku: v.sku, name: k.name, serves: v.serves, stock: v.stock })))
        .filter((x) => x.stock <= LOW_STOCK)
        .sort((a, b) => a.stock - b.stock),
      packing: [...packing.values()].sort((a, b) => a.sku.localeCompare(b.sku)),
    };
  },

  async listOrders(filter, search) {
    const s = admin();
    const q = search.replace(/\D/g, "");
    return s.orders
      .filter((o) => filter === "all" || FILTER_STATUSES[filter].includes(o.status))
      .filter((o) => (q.length === 10 ? o.address.phone === q : q ? String(o.orderNo) === q : true))
      .map(({ userId: _u, ...o }) => o);
  },
  async setOrderStatus(id, status, note) {
    const s = admin();
    const o = s.orders.find((x) => x.id === id);
    if (!o) throw new BackendError("NOT_FOUND");
    if (o.status === "delivered" || o.status === "cancelled") throw new BackendError("ORDER_CLOSED");
    if (status === "cancelled") {
      setStatus(o, "cancelled");
      restock(s, o);
    } else {
      if (ORDER_FLOW.indexOf(status) <= ORDER_FLOW.indexOf(o.status)) throw new BackendError("BAD_STATUS");
      if (o.paymentMethod === "upi" && o.paymentStatus !== "paid") throw new BackendError("NOT_PAID");
      setStatus(o, status);
      if (status === "delivered" && o.paymentMethod === "cod") o.paymentStatus = "paid";
    }
    if (note?.trim()) o.events[o.events.length - 1].note = note.trim().slice(0, 200);
    save(s);
  },
  async markRefunded(id) {
    const s = admin();
    const o = s.orders.find((x) => x.id === id);
    if (!o || o.status !== "cancelled" || o.paymentStatus !== "paid") throw new BackendError("CANNOT_REFUND");
    o.paymentStatus = "refunded";
    o.events.push({ status: "cancelled", note: "Refunded", createdAt: new Date().toISOString() });
    save(s);
  },

  async listProducts() {
    const s = admin();
    return withStock(s, await catalog(s));
  },
  async saveProduct(kit, isNew) {
    const s = admin();
    validate(kit);
    const kits = await catalog(s);
    const i = kits.findIndex((k) => k.slug === kit.slug);
    if (isNew && i >= 0) throw new BackendError("SLUG_TAKEN");
    if (!isNew && i < 0) throw new BackendError("NOT_FOUND");
    if (!isNew && kits[i].variants.some((v) => !kit.variants.some((n) => n.serves === v.serves))) {
      throw new BackendError("INVALID_PRODUCT", "sizes");
    }
    const saved: AdminKit = {
      ...kit,
      variants: [...kit.variants]
        .sort((a, b) => a.serves - b.serves)
        .map((v) => ({ ...v, sku: skuFor(kit.slug, v.serves) })),
      recipe: {
        gas: kit.recipe.gas.filter((x) => x.en.trim()),
        induction: kit.recipe.induction.filter((x) => x.en.trim()),
        cooker: kit.recipe.cooker.filter((x) => x.en.trim()),
      },
    };
    if (isNew) {
      kits.push(saved);
      for (const v of saved.variants) putStock(s, v.sku, 0);
    } else {
      for (const v of saved.variants) {
        if (!kits[i].variants.some((o) => o.serves === v.serves)) putStock(s, v.sku, 0);
      }
      kits[i] = saved;
    }
    s.catalog = kits;
    save(s);
  },
  async setProductActive(slug, active) {
    const s = admin();
    const kits = await catalog(s);
    const k = kits.find((x) => x.slug === slug);
    if (!k) throw new BackendError("NOT_FOUND");
    k.active = active;
    s.catalog = kits;
    save(s);
  },

  async listStock() {
    const s = admin();
    return withStock(s, await catalog(s)).flatMap((k) =>
      k.variants.map((v) => ({ sku: v.sku, slug: k.slug, name: k.name, serves: v.serves, stock: v.stock, active: k.active })),
    );
  },
  async addStock(sku, delta) {
    const s = admin();
    if (!delta || Math.abs(delta) > 10000 || stockOf(s, sku) + delta < 0) throw new BackendError("INVALID_STOCK");
    putStock(s, sku, stockOf(s, sku) + delta);
    save(s);
    return stockOf(s, sku);
  },
  async setStock(sku, stock) {
    const s = admin();
    if (!Number.isInteger(stock) || stock < 0 || stock > 100000) throw new BackendError("INVALID_STOCK");
    putStock(s, sku, stock);
    save(s);
    return stock;
  },

  async listBoxes() {
    const s = admin();
    const kits = await loadKits();
    return [...(s.subs ?? [])].reverse().map((b) => ({
      id: b.id,
      status: b.status,
      planName: b.plan.name,
      kits: b.kitSlugs.map((slug) => kits.find((k) => k.slug === slug)?.name ?? { en: slug, hi: slug }),
      deliveryDay: b.deliveryDay,
      paymentMethod: b.paymentMethod,
      nextDeliveryOn: b.nextDeliveryOn,
      address: b.address,
      // demo boxes don't store a start time: use their first order's
      createdAt: s.orders.findLast((o) => o.subscriptionId === b.id)?.createdAt ?? "",
    }));
  },
  /** mirrors generate_box_orders() */
  async generateBoxOrders() {
    const s = admin();
    const kits = await loadKits();
    const horizon = addDays(today(), 2);
    let n = 0;
    for (const sub of s.subs ?? []) {
      while (sub.status === "active" && sub.nextDeliveryOn <= horizon) {
        if (sub.nextDeliveryOn < addDays(today(), 1)) {
          sub.nextDeliveryOn = nextDeliveryDate(sub.deliveryDay); // missed: move on, no late box
          continue;
        }
        if (!s.orders.some((o) => o.subscriptionId === sub.id && o.deliverOn === sub.nextDeliveryOn)) {
          const o = makeBoxOrder(s, sub, kits, sub.nextDeliveryOn);
          if (o.items.length === 0) s.orders.shift();
          else n++;
        }
        sub.nextDeliveryOn = addDays(sub.nextDeliveryOn, 7);
      }
    }
    save(s);
    return n;
  },
};
