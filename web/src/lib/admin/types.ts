import type { Address, Order, OrderStatus, PaymentMethod } from "../orders";
import type { Bi, Kit, Serves, Variant } from "../types";

export type AdminVariant = Variant & { sku: string; stock: number };
/** a kit as the admin edits it: inactive kits included, sizes carry stock */
export type AdminKit = Omit<Kit, "variants"> & { active: boolean; variants: AdminVariant[] };

export type LowStock = { sku: string; name: Bi; serves: Serves; stock: number };
export type PackLine = { sku: string; name: Bi; serves: Serves; qty: number };

export type Dashboard = {
  todayOrders: number;
  todayRevenue: number;
  weekRevenue: number;
  toConfirm: number;
  awaitingPayment: number;
  toPack: number;
  toShip: number;
  onTheWay: number;
  refundsDue: number;
  activeBoxes: number;
  pausedBoxes: number;
  lowStock: LowStock[];
  /** confirmed orders due within 2 days, summed per packet */
  packing: PackLine[];
};

export type OrderFilter = "todo" | "placed" | "confirmed" | "packed" | "on_the_way" | "delivered" | "cancelled" | "all";

export const FILTER_STATUSES: Record<Exclude<OrderFilter, "all">, OrderStatus[]> = {
  todo: ["placed", "confirmed", "packed", "shipped", "out_for_delivery"],
  placed: ["placed"],
  confirmed: ["confirmed"],
  packed: ["packed"],
  on_the_way: ["shipped", "out_for_delivery"],
  delivered: ["delivered"],
  cancelled: ["cancelled"],
};

/** the forward path an order takes; admins can jump ahead, never back */
export const ORDER_FLOW: OrderStatus[] = ["placed", "confirmed", "packed", "shipped", "out_for_delivery", "delivered"];

export type StockRow = { sku: string; slug: string; name: Bi; serves: Serves; stock: number; active: boolean };

export type AdminBox = {
  id: string;
  status: "active" | "paused" | "cancelled";
  planName: Bi;
  kits: Bi[];
  deliveryDay: number;
  paymentMethod: PaymentMethod;
  nextDeliveryOn: string;
  address: Address;
  createdAt: string;
};

/**
 * What the admin screens need. Every change goes through a checked server function
 * (admin_* in schema.sql); demo mode mirrors those rules in browser storage.
 */
export interface AdminBackend {
  isAdmin(): Promise<boolean>;
  dashboard(): Promise<Dashboard>;
  listOrders(filter: OrderFilter, search: string): Promise<Order[]>;
  setOrderStatus(id: string, status: OrderStatus, note?: string): Promise<void>;
  markRefunded(id: string): Promise<void>;
  listProducts(): Promise<AdminKit[]>;
  saveProduct(kit: AdminKit, isNew: boolean): Promise<void>;
  setProductActive(slug: string, active: boolean): Promise<void>;
  listStock(): Promise<StockRow[]>;
  addStock(sku: string, delta: number): Promise<number>;
  setStock(sku: string, stock: number): Promise<number>;
  listBoxes(): Promise<AdminBox[]>;
  generateBoxOrders(): Promise<number>;
}

/** the JSON admin_save_product() takes: same shape as kits.json */
export function productPayload(kit: AdminKit) {
  return {
    ...kit,
    variants: kit.variants.map(({ serves, price, mrp }) => ({ serves, price, mrp })),
  };
}

export const LOW_STOCK = 10;
