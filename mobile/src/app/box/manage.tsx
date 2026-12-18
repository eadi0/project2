import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { rupees } from "@/lib/format";
import { boxPayBy, boxTotal, type Subscription } from "@/lib/orders";
import type { Kit } from "@/lib/types";
import { RequireAuth, Retry } from "~/components/common";
import { confirmAsk, KitPicker, priceFor } from "~/components/forms";
import { StatusBadge } from "~/components/kit";
import { Button, Card, ErrorText, Loading, Row, Screen, Txt } from "~/components/ui";
import { backend, BackendError } from "~/lib/backend";
import { useCatalog } from "~/lib/catalog";
import { errorKey, L, T, useFormatDay, useServes, useT, type DictKey } from "~/lib/i18n";
import { C } from "~/lib/theme";

export default function BoxManagerScreen() {
  return <RequireAuth>{() => <Manager />}</RequireAuth>;
}

function Manager() {
  const { kits, plans } = useCatalog();
  const t = useT();
  const formatDay = useFormatDay();
  const servesLabel = useServes();
  const [sub, setSub] = useState<Subscription | null | undefined>(undefined);
  const [editing, setEditing] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [flash, setFlash] = useState<DictKey | null>(null);
  const [error, setError] = useState<DictKey | null>(null);

  const load = useCallback(
    () =>
      backend.getSubscription().then(
        (s) => setSub(s),
        () => setError("err.NETWORK"),
      ),
    [],
  );
  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function run(action: () => Promise<void>, confirmKey?: DictKey) {
    if (confirmKey && !(await confirmAsk(t(confirmKey), t("app.yes"), t("app.no")))) return;
    setBusy(true);
    setError(null);
    setFlash(null);
    try {
      await action();
      setFlash("bxm.done");
      setEditing(null);
    } catch (e) {
      setError(errorKey(e instanceof BackendError ? e.code : "UNKNOWN"));
    }
    setBusy(false);
    load();
  }

  if (sub === undefined) return error ? <Retry error={error} onRetry={load} /> : <Loading />;
  if (sub === null) {
    return (
      <Screen contentStyle={{ alignItems: "center", paddingTop: 60 }}>
        <Txt size={56}>📦</Txt>
        <Txt size={18} center>
          <T k="bxm.none" />
        </Txt>
        <Button label={<T k="box.cta" />} onPress={() => router.replace("/box")} style={{ alignSelf: "stretch" }} />
      </Screen>
    );
  }

  const plan = plans.find((p) => p.slug === sub.planSlug);
  const boxKits = sub.kitSlugs.map((s) => kits.find((k) => k.slug === s)).filter((k): k is Kit => !!k);
  const weekly = plan ? boxTotal(boxKits.reduce((n, k) => n + priceFor(k, plan), 0), plan.discountPct) : 0;
  const due = sub.orders.filter((o) => sub.paymentMethod === "upi" && o.status === "placed" && o.paymentStatus !== "paid");
  const openOrder = (id: string) => router.push({ pathname: "/order/[id]", params: { id } });

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={async () => {
        setRefreshing(true);
        await load();
        setRefreshing(false);
      }}
    >
      <Card style={{ backgroundColor: C.masala, gap: 12 }}>
        <Row style={{ justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Txt w="black" size={20} color={C.cream}>
              {plan ? <L v={plan.name} /> : sub.planSlug}
            </Txt>
            {plan && (
              <Txt size={14} color={C.cream}>
                {plan.kitsPerWeek} <T k="bx.kitsweek" /> · {servesLabel(plan.serves)}
              </Txt>
            )}
          </View>
          <View style={{ backgroundColor: sub.status === "active" ? C.leaf : C.haldi, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 }}>
            <Txt w="bold" size={12} color={sub.status === "active" ? C.white : C.masala}>
              <T k={`bxm.status.${sub.status}`} />
            </Txt>
          </View>
        </Row>
        <Row style={{ justifyContent: "space-between" }}>
          <View>
            <Txt size={13} color={C.haldiSoft}>
              <T k="bxm.next" />
            </Txt>
            <Txt w="bold" size={17} color={C.cream}>
              {sub.status === "active" ? formatDay(sub.nextDeliveryOn) : "—"}
            </Txt>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Txt size={13} color={C.haldiSoft}>
              <T k="bx.weekly" />
            </Txt>
            <Txt w="bold" size={17} color={C.cream}>
              {rupees(weekly)}
            </Txt>
          </View>
        </Row>
        <Txt size={14} color={C.cream}>
          <T k="bxm.every" />: <T k={`day.${sub.deliveryDay}` as DictKey} /> · {sub.paymentMethod === "upi" ? "UPI" : t("co.cod")}
        </Txt>
        {sub.status === "paused" && (
          <Txt size={14} color={C.cream}>
            <T k="bxm.paused.note" />
          </Txt>
        )}
      </Card>

      {due.map((o) => (
        <Pressable key={o.id} onPress={() => openOrder(o.id)}>
          <Card style={{ borderWidth: 2, borderColor: C.mirchi, gap: 6 }}>
            <Txt w="bold" color={C.mirchi}>
              ⚠ <T k="bxm.due" />
            </Txt>
            <Txt size={14}>
              {formatDay(o.deliverOn!)} · <T k="bxm.payby" /> {formatDay(boxPayBy(o)!)}
            </Txt>
            <Txt w="bold" color={C.mirchi}>
              <T k="pay.now" /> {rupees(o.total)} →
            </Txt>
          </Card>
        </Pressable>
      ))}

      {(flash || error) &&
        (error ? (
          <ErrorText>
            <T k={error} />
          </ErrorText>
        ) : (
          <Txt w="semibold" color={C.leaf}>
            <T k={flash!} />
          </Txt>
        ))}

      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <Txt w="black" size={18}>
            <T k="bxm.kits" />
          </Txt>
          {!editing && <Button small tone="ghost" label={<>✎ <T k="bxm.change" /></>} onPress={() => setEditing(sub.kitSlugs)} />}
        </Row>
        {editing && plan ? (
          <>
            <KitPicker kits={kits} plan={plan} picked={editing} onChange={setEditing} />
            <Txt size={13} color={C.masalaSoft}>
              <T k="bxm.applies" />
            </Txt>
            <Row>
              <Button tone="ghost" style={{ flex: 1 }} label={<T k="bxm.keep" />} onPress={() => setEditing(null)} />
              <Button
                style={{ flex: 1 }}
                busy={busy}
                disabled={editing.length !== plan.kitsPerWeek}
                label={<T k="bxm.savekits" />}
                onPress={() => run(() => backend.updateBoxKits(editing))}
              />
            </Row>
          </>
        ) : (
          boxKits.map((k) => (
            <Pressable key={k.slug} onPress={() => router.push({ pathname: "/kit/[slug]", params: { slug: k.slug } })}>
              <Row>
                <View style={{ width: 24, height: 24, borderRadius: 6, backgroundColor: k.color }} />
                <Txt w="semibold" style={{ flex: 1 }}>
                  <L v={k.name} />
                </Txt>
                {plan && <Txt color={C.masalaSoft}>{rupees(priceFor(k, plan))}</Txt>}
              </Row>
            </Pressable>
          ))
        )}
      </Card>

      {sub.status === "active" && <Button tone="ghost" disabled={busy} label={<>⏭ <T k="bxm.skip" /></>} onPress={() => run(() => backend.skipNextBox())} />}
      {sub.status === "active" ? (
        <Button tone="ghost" disabled={busy} label={<>⏸ <T k="bxm.pause" /></>} onPress={() => run(() => backend.pauseBox())} />
      ) : (
        <Button tone="leaf" disabled={busy} label={<>▶ <T k="bxm.resume" /></>} onPress={() => run(() => backend.resumeBox())} />
      )}
      <Button tone="ghost" disabled={busy} label={<T k="bxm.cancel" />} onPress={() => run(() => backend.cancelBox(), "bxm.cancel.confirm")} />
      {backend.simulateNextWeek && sub.status === "active" && (
        <Button tone="haldi" disabled={busy} label={<>🧪 <T k="bxm.demo.next" /></>} onPress={() => run(() => backend.simulateNextWeek!())} />
      )}

      <Card style={{ gap: 4 }}>
        <Txt w="black" size={18}>
          <T k="bxm.history" />
        </Txt>
        {sub.orders.map((o) => (
          <Pressable key={o.id} onPress={() => openOrder(o.id)} style={{ paddingVertical: 10, borderTopWidth: 1, borderTopColor: C.creamDark }}>
            <Row style={{ justifyContent: "space-between" }}>
              <Txt size={14}>
                <Txt w="bold" size={14}>#{o.orderNo}</Txt> · {o.deliverOn ? formatDay(o.deliverOn) : ""}
              </Txt>
              <Row>
                <StatusBadge status={o.status} />
                <Txt w="semibold" size={14}>
                  {rupees(o.total)}
                </Txt>
              </Row>
            </Row>
          </Pressable>
        ))}
      </Card>
    </Screen>
  );
}
