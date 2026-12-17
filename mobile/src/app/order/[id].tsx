import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { rupees } from "@/lib/format";
import { boxPayBy, canCancel, canPayNow, TRACK_STEPS, type Order } from "@/lib/orders";
import { RequireAuth, Retry, useReorder } from "~/components/common";
import { confirmAsk } from "~/components/forms";
import { PaymentBadge, StatusBadge } from "~/components/kit";
import { Button, Card, ErrorText, Loading, Row, Screen, SumLine, Txt } from "~/components/ui";
import { backend, BackendError } from "~/lib/backend";
import { errorKey, L, T, useFormatDate, useFormatDay, useServes, useT, type DictKey } from "~/lib/i18n";
import { usePay } from "~/lib/payment";
import { C } from "~/lib/theme";

function Timeline({ order }: { order: Order }) {
  const formatDate = useFormatDate();
  if (order.status === "cancelled") {
    return (
      <View style={{ gap: 10 }}>
        {order.events.map((e, i) => (
          <Row key={i} style={{ alignItems: "flex-start" }}>
            <View style={{ width: 12, height: 12, borderRadius: 6, marginTop: 6, backgroundColor: e.status === "cancelled" ? C.mirchi : C.creamDark }} />
            <View>
              <Txt w="bold">
                <T k={`st.${e.status}`} />
              </Txt>
              <Txt size={12} color={C.masalaSoft}>
                {formatDate(e.createdAt)}
              </Txt>
              {e.note && (
                <Txt size={12} color={C.mirchi}>
                  {e.note}
                </Txt>
              )}
            </View>
          </Row>
        ))}
      </View>
    );
  }
  const current = TRACK_STEPS.indexOf(order.status);
  return (
    <View>
      {TRACK_STEPS.map((s, i) => {
        const done = i <= current;
        const when = order.events.findLast((e) => e.status === s)?.createdAt;
        return (
          <View key={s} style={{ flexDirection: "row", gap: 14, minHeight: 48 }}>
            <View style={{ alignItems: "center" }}>
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: done ? C.leaf : C.white,
                  borderWidth: done ? 0 : 2,
                  borderColor: C.creamDark,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {done && (
                  <Txt w="bold" size={12} color={C.white}>
                    ✓
                  </Txt>
                )}
              </View>
              {i < TRACK_STEPS.length - 1 && <View style={{ flex: 1, width: 2, backgroundColor: i < current ? C.leaf : C.creamDark }} />}
            </View>
            <View style={{ paddingBottom: 12 }}>
              <Txt w={i === current ? "black" : "semibold"} color={done ? C.masala : C.masalaSoft}>
                <T k={`st.${s}`} />
              </Txt>
              {when && (
                <Txt size={12} color={C.masalaSoft}>
                  {formatDate(when)}
                </Txt>
              )}
            </View>
          </View>
        );
      })}
    </View>
  );
}

export default function OrderScreen() {
  const { id, placed } = useLocalSearchParams<{ id: string; placed?: string }>();
  return <RequireAuth>{(user) => <Detail id={id} phone={user.phone} justPlaced={placed === "1"} />}</RequireAuth>;
}

function Detail({ id, phone, justPlaced }: { id: string; phone: string; justPlaced: boolean }) {
  const t = useT();
  const formatDate = useFormatDate();
  const formatDay = useFormatDay();
  const servesLabel = useServes();
  const reorder = useReorder();
  const pay = usePay();
  const [order, setOrder] = useState<Order | null | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<DictKey | null>(null);

  const load = useCallback(
    () =>
      backend.getOrder(id).then(
        (o) => {
          setOrder(o);
          setError(null);
        },
        () => setError("err.NETWORK"),
      ),
    [id],
  );

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function payNow() {
    setBusy(true);
    setError(null);
    try {
      const req = await backend.retryPayment(id);
      const outcome = await pay(id, req, phone);
      if (outcome === "verify_pending") setError("err.PAYMENT_VERIFY_FAILED");
    } catch (e) {
      setError(errorKey(e instanceof BackendError ? e.code : "UNKNOWN"));
    }
    setBusy(false);
    load();
  }

  async function cancel() {
    if (!(await confirmAsk(t("ord.cancel.confirm"), t("app.yes"), t("app.no")))) return;
    setBusy(true);
    try {
      await backend.cancelOrder(id);
    } catch (e) {
      setError(errorKey(e instanceof BackendError ? e.code : "UNKNOWN"));
    }
    setBusy(false);
    load();
  }

  if (order === undefined) return error ? <Retry error={error} onRetry={load} /> : <Loading />;
  if (order === null) {
    return (
      <Screen contentStyle={{ alignItems: "center", paddingTop: 60 }}>
        <Txt size={56}>🔍</Txt>
        <Txt w="bold" center>
          <T k="ord.notfound" />
        </Txt>
        <Button label={<T k="ord.title" />} onPress={() => router.replace("/orders")} style={{ alignSelf: "stretch" }} />
      </Screen>
    );
  }

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }}
    >
      {justPlaced && order.status !== "cancelled" && (
        <Card style={{ backgroundColor: C.leaf }}>
          <Txt w="black" size={22} color={C.white}>
            <T k="ord.placed" />
          </Txt>
          <Txt size={14} color={C.white}>
            <T k="ord.placed.sub" />
          </Txt>
        </Card>
      )}
      <Row style={{ justifyContent: "space-between", flexWrap: "wrap" }}>
        <View>
          <Txt w="black" size={22}>
            <T k="ord.no" /> #{order.orderNo}
          </Txt>
          <Txt size={13} color={C.masalaSoft}>
            {formatDate(order.createdAt)}
          </Txt>
        </View>
        <StatusBadge status={order.status} />
      </Row>

      {order.subscriptionId && order.deliverOn && (
        <Pressable onPress={() => router.push("/box/manage")} style={{ backgroundColor: C.haldiSoft, borderRadius: 16, padding: 14, flexDirection: "row", justifyContent: "space-between" }}>
          <Txt size={14} style={{ flex: 1 }}>
            📦 <Txt w="bold" size={14}><T k="ord.box" /></Txt> · <T k="ord.deliveron" /> {formatDay(order.deliverOn)}
          </Txt>
          <Txt w="bold" color={C.mirchi}>
            →
          </Txt>
        </Pressable>
      )}

      {canPayNow(order) && (
        <Card style={{ borderWidth: 2, borderColor: C.mirchi, gap: 10 }}>
          <Txt w="semibold" size={14} color={C.mirchi}>
            ⚠{" "}
            {order.subscriptionId ? (
              <>
                <T k="bxm.due" /> · <T k="bxm.payby" /> {formatDay(boxPayBy(order)!)}
              </>
            ) : (
              <T k="pay.pending" />
            )}
          </Txt>
          <Button busy={busy} onPress={payNow} label={<>{t("pay.now")} {rupees(order.total)}</>} />
        </Card>
      )}

      {error && (
        <ErrorText>
          <T k={error} />
        </ErrorText>
      )}

      <Card style={{ gap: 12 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <Txt w="black">
            🚚 <T k="ord.track" />
          </Txt>
          <Button small tone="ghost" label={<>↻ <T k="ord.refresh" /></>} onPress={load} />
        </Row>
        <Timeline order={order} />
      </Card>

      <Card style={{ gap: 8 }}>
        <Txt w="black">
          <T k="ord.items" />
        </Txt>
        {order.items.map((i) => (
          <Row key={`${i.slug}-${i.serves}`} style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
            <Pressable style={{ flex: 1 }} onPress={() => router.push({ pathname: "/kit/[slug]", params: { slug: i.slug } })}>
              <Txt size={14} w="semibold">
                <L v={i.name} /> × {i.qty}
              </Txt>
              <Txt size={12} color={C.masalaSoft}>
                {servesLabel(i.serves)}
              </Txt>
            </Pressable>
            <Txt size={14}>{rupees(i.unitPrice * i.qty)}</Txt>
          </Row>
        ))}
        <View style={{ borderTopWidth: 1, borderTopColor: C.creamDark, paddingTop: 8, gap: 4 }}>
          <SumLine label={<T k="cart.subtotal" />} value={rupees(order.subtotal)} />
          {order.discount > 0 && <SumLine label={<T k="bx.discount" />} value={`−${rupees(order.discount)}`} color={C.leaf} />}
          <SumLine label={<T k="cart.delivery" />} value={order.deliveryFee ? rupees(order.deliveryFee) : t("cart.free")} />
          <SumLine label={<T k="cart.total" />} value={rupees(order.total)} bold />
        </View>
        <View style={{ alignItems: "flex-end" }}>
          <PaymentBadge order={order} />
        </View>
      </Card>

      <Card style={{ gap: 4 }}>
        <Txt w="black">
          📍 <T k="ord.deliverto" />
        </Txt>
        <Txt size={14}>
          <Txt w="semibold" size={14}>
            {order.address.name}
          </Txt>
          , +91 {order.address.phone}
        </Txt>
        <Txt size={14}>
          {order.address.line1}
          {order.address.line2 ? `, ${order.address.line2}` : ""}, {order.address.city} {order.address.pincode}
        </Txt>
      </Card>

      <Button label={<>↻ <T k="ord.reorder" /></>} onPress={() => reorder(order)} />
      {canCancel(order) && <Button tone="ghost" busy={busy} label={<T k="ord.cancel" />} onPress={cancel} />}
    </Screen>
  );
}
