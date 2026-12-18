import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { priceCart, useCart } from "@/lib/cart";
import { rupees } from "@/lib/format";
import { COD_LIMIT, type PaymentMethod } from "@/lib/orders";
import { PaymentPicker, useAddressPicker } from "~/components/forms";
import { Button, Card, ErrorText, Row, Screen, SumLine, Txt } from "~/components/ui";
import { RequireAuth } from "~/components/common";
import { backend, BackendError } from "~/lib/backend";
import { useCatalog } from "~/lib/catalog";
import { errorKey, L, T, useServes, useT, type DictKey } from "~/lib/i18n";
import { usePay } from "~/lib/payment";
import { C } from "~/lib/theme";

export default function CheckoutScreen() {
  return <RequireAuth>{(user) => <Checkout phone={user.phone} />}</RequireAuth>;
}

function Checkout({ phone }: { phone: string }) {
  const { lines, clear } = useCart();
  const { kits } = useCatalog();
  const t = useT();
  const servesLabel = useServes();
  const pay = usePay();
  const { section, resolve } = useAddressPicker();
  const [payment, setPayment] = useState<PaymentMethod>(backend.upiEnabled ? "upi" : "cod");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: DictKey; detail?: string } | null>(null);
  // frozen once placed: the cart empties while the payment sheet is still open
  const [frozen, setFrozen] = useState<ReturnType<typeof priceCart> | null>(null);
  const priced = frozen ?? priceCart(lines, kits);
  const { rows, subtotal, delivery, total } = priced;
  const codAllowed = total <= COD_LIMIT;
  const method: PaymentMethod = payment === "cod" && !codAllowed ? "upi" : payment;

  if (rows.length === 0) {
    return (
      <Screen contentStyle={{ alignItems: "center", paddingTop: 60 }}>
        <Txt size={56}>🛒</Txt>
        <Txt w="bold" center>
          <T k="cart.empty" />
        </Txt>
        <Button label={<T k="best.all" />} onPress={() => router.replace("/kits")} style={{ alignSelf: "stretch" }} />
      </Screen>
    );
  }

  async function place() {
    setError(null);
    const address = await resolve();
    if (!address) return setError({ key: "co.fix" });
    setBusy(true);
    try {
      const res = await backend.placeOrder({
        items: rows.map(({ slug, serves, qty }) => ({ slug, serves, qty })),
        address,
        payment: method,
      });
      setFrozen(priced);
      clear();
      if (res.payment) await pay(res.orderId, res.payment, phone);
      router.replace({ pathname: "/order/[id]", params: { id: res.orderId, placed: "1" } });
    } catch (e) {
      setError({ key: errorKey(e instanceof BackendError ? e.code : "UNKNOWN"), detail: e instanceof BackendError ? e.detail : undefined });
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <Screen>
        {section}
        <PaymentPicker value={method} onChange={setPayment} codAllowed={codAllowed} />
        <Card style={{ gap: 8 }}>
          <Txt w="black" size={18}>
            <T k="co.summary" />
          </Txt>
          {rows.map((r) => (
            <Row key={`${r.slug}-${r.serves}`} style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <Txt size={14}>
                  <L v={r.kit.name} /> × {r.qty}
                </Txt>
                <Txt size={12} color={C.masalaSoft}>
                  {servesLabel(r.serves)}
                </Txt>
              </View>
              <Txt w="semibold" size={14}>
                {rupees(r.price * r.qty)}
              </Txt>
            </Row>
          ))}
          <View style={{ borderTopWidth: 1, borderTopColor: C.creamDark, paddingTop: 8, gap: 4 }}>
            <SumLine label={<T k="cart.subtotal" />} value={rupees(subtotal)} />
            <SumLine label={<T k="cart.delivery" />} value={delivery ? rupees(delivery) : t("cart.free")} color={delivery ? undefined : C.leaf} />
            <SumLine label={<T k="cart.total" />} value={rupees(total)} bold />
          </View>
        </Card>
        {error && (
          <ErrorText>
            <T k={error.key} /> {error.detail}
          </ErrorText>
        )}
      </Screen>
      <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: C.creamDark, gap: 6 }}>
        <Button
          testID="place-order"
          busy={busy}
          onPress={place}
          label={busy ? <T k="co.placing" /> : method === "upi" ? <>{t("co.pay")} {rupees(total)}</> : <T k="co.place" />}
        />
        {backend.mode === "demo" && (
          <Txt size={12} center color={C.masalaSoft}>
            🧪 <T k="auth.demo" />
          </Txt>
        )}
      </View>
    </View>
  );
}
