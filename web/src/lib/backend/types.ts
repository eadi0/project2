import type { CartLine } from "../cart";
import type { Address, Order, PaymentMethod, PaymentRequest, RazorpaySuccess, Subscription } from "../orders";
import type { Plan } from "../types";

export type AppUser = { id: string; phone: string };

export class BackendError extends Error {
  constructor(
    public code: string,
    public detail?: string,
  ) {
    super(code);
  }
}

export type PlaceOrderResult = { orderId: string; payment?: PaymentRequest; error?: string };

/**
 * Everything the customer screens need from the server.
 * Two implementations: live (Supabase + Razorpay) and demo (browser storage, OTP 123456).
 */
export interface Backend {
  mode: "live" | "demo";
  upiEnabled: boolean;

  getUser(): Promise<AppUser | null>;
  onAuthChange(cb: (user: AppUser | null) => void): () => void;
  sendOtp(phone: string): Promise<void>;
  verifyOtp(phone: string, code: string): Promise<AppUser>;
  signOut(): Promise<void>;
  /** removes the account; old orders stay for tax records without name, phone or street */
  deleteAccount(): Promise<void>;

  listAddresses(): Promise<Address[]>;
  saveAddress(a: Address): Promise<Address>;

  placeOrder(input: { items: CartLine[]; address: Address; payment: PaymentMethod }): Promise<PlaceOrderResult>;
  /** after Razorpay Checkout succeeds (live) or the demo sheet's Pay button (demo) */
  confirmPayment(orderId: string, result: RazorpaySuccess | { demo: true }): Promise<void>;
  /** demo sheet's "Fail" button; live failures are reported by the webhook */
  failPayment(orderId: string): Promise<void>;
  retryPayment(orderId: string): Promise<PaymentRequest>;

  listOrders(): Promise<Order[]>;
  getOrder(id: string): Promise<Order | null>;
  cancelOrder(id: string): Promise<void>;

  /** the customer's active or paused student box */
  getSubscription(): Promise<Subscription | null>;
  /** starts a box and places the first week's order */
  createSubscription(input: {
    plan: Plan;
    kits: string[];
    deliveryDay: number;
    address: Address;
    payment: PaymentMethod;
  }): Promise<PlaceOrderResult>;
  updateBoxKits(kits: string[]): Promise<void>;
  skipNextBox(): Promise<void>;
  pauseBox(): Promise<void>;
  resumeBox(): Promise<void>;
  cancelBox(): Promise<void>;
  /** demo only: runs the daily job, creating next week's box order */
  simulateNextWeek?(): Promise<void>;
}
