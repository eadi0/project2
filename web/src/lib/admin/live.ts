import { refreshCatalog } from "@/app/admin/actions";
import { BackendError } from "../backend/types";
import { ORDER_COLUMNS, sb, toOrder, type OrderRow } from "../backend/live";
import type { Address } from "../orders";
import type { CookMethod, Serves } from "../types";
import { FILTER_STATUSES, productPayload, type AdminBackend, type AdminKit, type Dashboard } from "./types";

/** turns a Postgres "raise exception 'CODE'" into a BackendError */
function fail(error: { message: string } | null): never {
  const m = error?.message.match(/^([A-Z_]+)(?::(.*))?$/);
  throw new BackendError(m ? m[1] : "NETWORK", m?.[2]);
}

async function rpc<T>(fn: string, args?: Record<string, unknown>): Promise<T> {
  const { data, error } = await sb().rpc(fn, args);
  if (error) fail(error);
  return data as T;
}

/** product edits show on the shop once its cached catalog is refreshed */
async function refreshShop(slug: string) {
  const { data } = await sb().auth.getSession();
  await refreshCatalog(data.session?.access_token ?? "", slug).catch(() => {});
}

const PRODUCT_COLUMNS =
  "slug,name_en,name_hi,tagline_en,tagline_hi,description_en,description_hi,category,is_veg,spice_level,cook_minutes,color," +
  "is_bestseller,is_active,video_url,image_url,inside,you_need,sort_order," +
  "product_variants(serves,price,mrp,stock,sku),recipe_steps(method,position,text_en,text_hi)";

type ProductRow = {
  slug: string;
  name_en: string;
  name_hi: string;
  tagline_en: string;
  tagline_hi: string;
  description_en: string;
  description_hi: string;
  category: AdminKit["category"];
  is_veg: boolean;
  spice_level: 1 | 2 | 3;
  cook_minutes: number;
  color: string;
  is_bestseller: boolean;
  is_active: boolean;
  video_url: string | null;
  image_url: string | null;
  inside: AdminKit["inside"];
  you_need: AdminKit["youNeed"];
  product_variants: { serves: Serves; price: number; mrp: number; stock: number; sku: string }[];
  recipe_steps: { method: CookMethod; position: number; text_en: string; text_hi: string }[];
};

function toKit(p: ProductRow): AdminKit {
  const recipe: AdminKit["recipe"] = { gas: [], induction: [], cooker: [] };
  [...p.recipe_steps]
    .sort((a, b) => a.position - b.position)
    .forEach((s) => recipe[s.method].push({ en: s.text_en, hi: s.text_hi }));
  return {
    slug: p.slug,
    name: { en: p.name_en, hi: p.name_hi },
    tagline: { en: p.tagline_en, hi: p.tagline_hi },
    description: { en: p.description_en, hi: p.description_hi },
    category: p.category,
    isVeg: p.is_veg,
    spice: p.spice_level,
    cookMinutes: p.cook_minutes,
    color: p.color,
    bestseller: p.is_bestseller,
    active: p.is_active,
    videoUrl: p.video_url,
    imageUrl: p.image_url,
    inside: p.inside,
    youNeed: p.you_need,
    recipe,
    variants: [...p.product_variants].sort((a, b) => a.serves - b.serves),
  };
}

type DashRow = {
  today_orders: number;
  today_revenue: number;
  week_revenue: number;
  to_confirm: number;
  awaiting_payment: number;
  to_pack: number;
  to_ship: number;
  on_the_way: number;
  refunds_due: number;
  active_boxes: number;
  paused_boxes: number;
  low_stock: { sku: string; name_en: string; name_hi: string; serves: Serves; stock: number }[];
  packing: { sku: string; name_en: string; name_hi: string; serves: Serves; qty: number }[];
};

export const liveAdmin: AdminBackend = {
  async isAdmin() {
    const { data } = await sb().rpc("is_admin");
    return data === true;
  },

  async dashboard() {
    const d = await rpc<DashRow>("admin_dashboard");
    return {
      todayOrders: d.today_orders,
      todayRevenue: d.today_revenue,
      weekRevenue: d.week_revenue,
      toConfirm: d.to_confirm,
      awaitingPayment: d.awaiting_payment,
      toPack: d.to_pack,
      toShip: d.to_ship,
      onTheWay: d.on_the_way,
      refundsDue: d.refunds_due,
      activeBoxes: d.active_boxes,
      pausedBoxes: d.paused_boxes,
      lowStock: d.low_stock.map((x) => ({ sku: x.sku, serves: x.serves, stock: x.stock, name: { en: x.name_en, hi: x.name_hi } })),
      packing: d.packing.map((x) => ({ sku: x.sku, serves: x.serves, qty: x.qty, name: { en: x.name_en, hi: x.name_hi } })),
    } satisfies Dashboard;
  },

  async listOrders(filter, search) {
    let q = sb().from("orders").select(ORDER_COLUMNS).order("created_at", { ascending: false }).limit(100);
    if (filter !== "all") q = q.in("status", FILTER_STATUSES[filter]);
    const s = search.replace(/\D/g, "");
    if (s.length === 10) q = q.eq("address->>phone", s);
    else if (s) q = q.eq("order_no", Number(s));
    const { data, error } = await q;
    if (error) fail(null);
    return (data as unknown as OrderRow[]).map(toOrder);
  },
  async setOrderStatus(id, status, note) {
    await rpc("admin_set_order_status", { p_order: id, p_status: status, p_note: note ?? null });
  },
  async markRefunded(id) {
    await rpc("admin_mark_refunded", { p_order: id });
  },

  async listProducts() {
    const { data, error } = await sb().from("products").select(PRODUCT_COLUMNS).order("sort_order");
    if (error) fail(null);
    return (data as unknown as ProductRow[]).map(toKit);
  },
  async saveProduct(kit, isNew) {
    await rpc("admin_save_product", { p: productPayload(kit), p_new: isNew });
    await refreshShop(kit.slug);
  },
  async setProductActive(slug, active) {
    await rpc("admin_set_product_active", { p_slug: slug, p_active: active });
    await refreshShop(slug);
  },

  async listStock() {
    const kits = await liveAdmin.listProducts();
    return kits.flatMap((k) =>
      k.variants.map((v) => ({ sku: v.sku, slug: k.slug, name: k.name, serves: v.serves, stock: v.stock, active: k.active })),
    );
  },
  addStock: (sku, delta) => rpc<number>("admin_add_stock", { p_sku: sku, p_delta: delta }),
  setStock: (sku, stock) => rpc<number>("admin_set_stock", { p_sku: sku, p_stock: stock }),

  async listBoxes() {
    const { data, error } = await sb()
      .from("subscriptions")
      .select(
        "id,status,delivery_day,payment_method,next_delivery_on,address,created_at," +
          "subscription_plans(name_en,name_hi),subscription_items(products(name_en,name_hi))",
      )
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) fail(null);
    type Row = {
      id: string;
      status: "active" | "paused" | "cancelled";
      delivery_day: number;
      payment_method: "upi" | "cod";
      next_delivery_on: string;
      address: Address;
      created_at: string;
      subscription_plans: { name_en: string; name_hi: string };
      subscription_items: { products: { name_en: string; name_hi: string } }[];
    };
    return (data as unknown as Row[]).map((r) => ({
      id: r.id,
      status: r.status,
      planName: { en: r.subscription_plans.name_en, hi: r.subscription_plans.name_hi },
      kits: r.subscription_items.map((i) => ({ en: i.products.name_en, hi: i.products.name_hi })),
      deliveryDay: r.delivery_day,
      paymentMethod: r.payment_method,
      nextDeliveryOn: r.next_delivery_on,
      address: r.address,
      createdAt: r.created_at,
    }));
  },
  generateBoxOrders: () => rpc<number>("admin_generate_box_orders"),
};
