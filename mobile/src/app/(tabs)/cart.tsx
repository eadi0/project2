import { router } from "expo-router";
import { View } from "react-native";
import { FREE_DELIVERY_ABOVE, priceCart, useCart } from "@/lib/cart";
import { rupees } from "@/lib/format";
import { Packet, QtyStepper } from "~/components/kit";
import { Button, Card, Row, Screen, SumLine, Txt } from "~/components/ui";
import { useCatalog } from "~/lib/catalog";
import { L, T, useServes, useT } from "~/lib/i18n";
import { C } from "~/lib/theme";

export default function Cart() {
  const { lines, setQty } = useCart();
  const { kits } = useCatalog();
  const t = useT();
  const servesLabel = useServes();
  const { rows, subtotal, delivery, total } = priceCart(lines, kits);

  if (rows.length === 0) {
    return (
      <Screen contentStyle={{ alignItems: "center", paddingTop: 60 }}>
        <Txt size={56}>🛒</Txt>
        <Txt w="bold" size={18} center>
          <T k="cart.empty" />
        </Txt>
        <Button label={<T k="hero.cta" />} onPress={() => router.push("/kits")} style={{ alignSelf: "stretch" }} />
      </Screen>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <Screen>
        {rows.map((r) => (
          <Card key={`${r.slug}-${r.serves}`} style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
            <Packet kit={r.kit} size={44} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt w="bold">
                <L v={r.kit.name} />
              </Txt>
              <Txt size={13} color={C.masalaSoft}>
                {servesLabel(r.serves)} · {rupees(r.price)}
              </Txt>
              <Row style={{ justifyContent: "space-between", marginTop: 4 }}>
                <QtyStepper qty={r.qty} onChange={(n) => setQty(r.slug, r.serves, n)} label={r.kit.name.en} />
                <Txt w="black">{rupees(r.price * r.qty)}</Txt>
              </Row>
            </View>
          </Card>
        ))}
        <Card style={{ gap: 6 }}>
          <SumLine label={<T k="cart.subtotal" />} value={rupees(subtotal)} />
          <SumLine label={<T k="cart.delivery" />} value={delivery ? rupees(delivery) : t("cart.free")} color={delivery ? undefined : C.leaf} />
          {delivery > 0 && (
            <Txt size={13} color={C.mirchi}>
              {rupees(FREE_DELIVERY_ABOVE - subtotal)} <T k="cart.freeleft" />
            </Txt>
          )}
          <SumLine label={<T k="cart.total" />} value={rupees(total)} bold />
        </Card>
      </Screen>
      <View style={{ padding: 16, backgroundColor: C.cream, borderTopWidth: 1, borderTopColor: C.creamDark }}>
        <Button label={<>{t("cart.checkout")} · {rupees(total)}</>} onPress={() => router.push("/checkout")} />
      </View>
    </View>
  );
}
