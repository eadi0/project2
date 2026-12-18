import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { rupees } from "@/lib/format";
import type { PaymentRequest } from "@/lib/orders";
import { Button, Txt } from "~/components/ui";
import { backend } from "./backend";
import { SITE_URL } from "./config";
import { T } from "./i18n";
import { C, radius } from "./theme";

export type PayOutcome = "paid" | "dismissed" | "failed" | "verify_pending";
type Pay = (orderId: string, req: PaymentRequest, phone: string) => Promise<PayOutcome>;

const PayContext = createContext<Pay | null>(null);

/**
 * Live: the website's /pay page runs Razorpay Checkout (UPI apps, cards) in a
 * browser sheet and sends us back to masalakit://pay?status=... The server marks
 * the order paid (signature check or webhook); we re-read the order to be sure.
 * Demo: a fake sheet, like the website's.
 */
export function PaymentProvider({ children }: { children: React.ReactNode }) {
  const [demo, setDemo] = useState<{ amount: number } | null>(null);
  const resolver = useRef<((ok: boolean) => void) | null>(null);

  const pay = useCallback<Pay>(async (orderId, req, phone) => {
    if (req.kind === "demo") {
      const ok = await new Promise<boolean>((resolve) => {
        resolver.current = resolve;
        setDemo({ amount: req.amount });
      });
      setDemo(null);
      if (!ok) {
        await backend.failPayment(orderId);
        return "failed";
      }
      await backend.confirmPayment(orderId, { demo: true });
      return "paid";
    }

    const back = Linking.createURL("pay");
    const url =
      `${SITE_URL}/pay?o=${encodeURIComponent(req.razorpayOrderId)}&a=${req.amount}` +
      `&c=${encodeURIComponent(phone)}&return=${encodeURIComponent(back)}`;
    const result = await WebBrowser.openAuthSessionAsync(url, back);
    const status = result.type === "success" ? Linking.parse(result.url).queryParams?.status : undefined;
    if (status === "paid") return "paid";
    if (status === "pending") return "verify_pending";
    if (status === "failed") return "failed";
    // closed the sheet: the payment may still have gone through, so check the order
    const order = await backend.getOrder(orderId).catch(() => null);
    return order?.paymentStatus === "paid" ? "paid" : "dismissed";
  }, []);

  const answer = (ok: boolean) => {
    resolver.current?.(ok);
    resolver.current = null;
  };

  return (
    <PayContext.Provider value={pay}>
      {children}
      <Modal visible={!!demo} transparent animationType="slide" onRequestClose={() => answer(false)}>
        <Pressable style={{ flex: 1, backgroundColor: "rgba(74,38,23,0.5)" }} onPress={() => answer(false)} />
        <View style={{ backgroundColor: C.white, padding: 24, borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, gap: 10 }}>
          <Txt w="black" size={20}>
            <T k="pay.demo.title" />
          </Txt>
          <Txt w="black" size={32}>
            {demo ? rupees(demo.amount) : ""}
          </Txt>
          <Txt color={C.masalaSoft}>
            <T k="pay.demo.sub" />
          </Txt>
          <Button onPress={() => answer(true)} label={<T k="pay.demo.ok" />} tone="leaf" />
          <Button onPress={() => answer(false)} label={<T k="pay.demo.fail" />} tone="ghost" />
        </View>
      </Modal>
    </PayContext.Provider>
  );
}

export function usePay() {
  const ctx = useContext(PayContext);
  if (!ctx) throw new Error("usePay must be used inside PaymentProvider");
  return ctx;
}
