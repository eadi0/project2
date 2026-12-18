import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { rupees } from "@/lib/format";
import type { Order } from "@/lib/orders";
import { LoginPrompt, useReorder } from "~/components/common";
import { PaymentBadge, StatusBadge } from "~/components/kit";
import { Button, Card, ErrorText, Loading, Row, Screen, Txt } from "~/components/ui";
import { useAuth } from "~/lib/auth";
import { backend } from "~/lib/backend";
import { L, T, errorKey, useFormatDate, useServes } from "~/lib/i18n";
import { C } from "~/lib/theme";

export default function Orders() {
  const { user, loading } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const formatDate = useFormatDate();
  const servesLabel = useServes();
  const reorder = useReorder();

  const load = useCallback(async () => {
    if (!user) return;
    try {
      setOrders(await backend.listOrders());
      setError(null);
    } catch (e) {
      setError(errorKey((e as { code?: string }).code ?? "NETWORK"));
    }
  }, [user]);

  // fresh every time the tab is opened (statuses change as the shop works)
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  if (loading) return <Loading />;
  if (!user) return <LoginPrompt next="/orders" />;
  if (!orders && !error) return <Loading />;

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }}
    >
      {error && (
        <ErrorText>
          <T k={error as Parameters<typeof T>[0]["k"]} />
        </ErrorText>
      )}
      {orders?.length === 0 && (
        <View style={{ alignItems: "center", gap: 12, paddingTop: 40 }}>
          <Txt size={56}>🧾</Txt>
          <Txt w="bold" size={18}>
            <T k="ord.empty" />
          </Txt>
          <Button label={<T k="hero.cta" />} onPress={() => router.push("/kits")} style={{ alignSelf: "stretch" }} />
        </View>
      )}
      {orders?.map((o) => (
        <Card key={o.id} style={{ gap: 8 }}>
          <Pressable
            accessibilityRole="link"
            onPress={() => router.push({ pathname: "/order/[id]", params: { id: o.id } })}
            style={{ gap: 6 }}
          >
            <Row style={{ justifyContent: "space-between" }}>
              <Txt w="black" size={17}>
                #{o.orderNo}
              </Txt>
              <StatusBadge status={o.status} />
            </Row>
            <Row style={{ justifyContent: "space-between" }}>
              <Txt size={13} color={C.masalaSoft}>
                {formatDate(o.createdAt)}
                {o.subscriptionId ? " · 📦" : ""}
              </Txt>
              <PaymentBadge order={o} />
            </Row>
            {o.items.map((i) => (
              <Txt key={`${i.slug}-${i.serves}`} size={14}>
                <L v={i.name} /> · {servesLabel(i.serves)} × {i.qty}
              </Txt>
            ))}
            <Row style={{ justifyContent: "space-between" }}>
              <Txt w="black">{rupees(o.total)}</Txt>
              <Txt w="bold" color={C.mirchi}>
                <T k="ord.track" /> →
              </Txt>
            </Row>
          </Pressable>
          <Button small tone="ghost" label={<>↻ <T k="ord.reorder" /></>} onPress={() => reorder(o)} />
        </Card>
      ))}
    </Screen>
  );
}
