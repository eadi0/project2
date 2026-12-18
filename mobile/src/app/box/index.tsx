import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { rupees } from "@/lib/format";
import { boxTotal, DELIVERY_DAYS, nextDeliveryDate, type PaymentMethod } from "@/lib/orders";
import type { Plan } from "@/lib/types";
import { KitPicker, PaymentPicker, priceFor, useAddressPicker } from "~/components/forms";
import { Button, Card, Chip, ErrorText, Row, Screen, SumLine, Txt } from "~/components/ui";
import { useAuth } from "~/lib/auth";
import { backend, BackendError } from "~/lib/backend";
import { useCatalog } from "~/lib/catalog";
import { errorKey, L, T, useFormatDay, useServes, useT, type DictKey } from "~/lib/i18n";
import { usePay } from "~/lib/payment";
import { C, radius } from "~/lib/theme";

type Draft = { plan: string; picked: string[]; day: number };

function Step({ title, children }: { title: DictKey; children: React.ReactNode }) {
  return (
    <Card style={{ gap: 12 }}>
      <Txt w="black" size={18}>
        <T k={title} />
      </Txt>
      {children}
    </Card>
  );
}

/** Address, payment and the start button, for signed-in users. */
function StartBox({ draft, plan, total, phone }: { draft: Draft; plan: Plan; total: number; phone: string }) {
  const { section, resolve } = useAddressPicker();
  const pay = usePay();
  const t = useT();
  const [payment, setPayment] = useState<PaymentMethod>(backend.upiEnabled ? "upi" : "cod");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<{ key: DictKey; detail?: string } | null>(null);
  const ready = draft.picked.length === plan.kitsPerWeek;

  async function start() {
    setError(null);
    const address = await resolve();
    if (!address) return setError({ key: "co.fix" });
    setBusy(true);
    try {
      const res = await backend.createSubscription({ plan, kits: draft.picked, deliveryDay: draft.day, address, payment });
      if (res.payment) await pay(res.orderId, res.payment, phone);
      router.replace({ pathname: "/order/[id]", params: { id: res.orderId, placed: "1" } });
    } catch (e) {
      setError({ key: errorKey(e instanceof BackendError ? e.code : "UNKNOWN"), detail: e instanceof BackendError ? e.detail : undefined });
      setBusy(false);
    }
  }

  return (
    <>
      {section}
      <PaymentPicker value={payment} onChange={setPayment} codAllowed codNote="bx.cod.sub">
        {payment === "upi" && (
          <View style={{ backgroundColor: C.haldiSoft, borderRadius: radius.sm, padding: 10 }}>
            <Txt size={14}>
              <T k="bx.upi.note" />
            </Txt>
          </View>
        )}
      </PaymentPicker>
      {error && (
        <ErrorText>
          <T k={error.key} /> {error.detail}
        </ErrorText>
      )}
      <Button
        testID="start-box"
        busy={busy}
        disabled={!ready}
        onPress={start}
        label={busy ? <T k="co.placing" /> : ready ? <>{t("bx.start")} · {rupees(total)}</> : <T k="bx.pickmore" />}
      />
    </>
  );
}

export default function BoxBuilder() {
  const { kits, plans } = useCatalog();
  const { user, loading } = useAuth();
  const formatDay = useFormatDay();
  const servesLabel = useServes();
  const [draft, setDraft] = useState<Draft>(() => ({
    plan: plans.find((p) => p.slug === "student")?.slug ?? plans[0]?.slug ?? "",
    picked: [],
    day: DELIVERY_DAYS[0],
  }));
  const [hasBox, setHasBox] = useState(false);

  useEffect(() => {
    if (user) backend.getSubscription().then((s) => setHasBox(!!s), () => {});
  }, [user]);

  const plan = plans.find((p) => p.slug === draft.plan) ?? plans[0];
  if (!plan) return null;
  const picked = draft.picked.filter((slug) => kits.some((k) => k.slug === slug));
  const subtotal = picked.reduce((n, slug) => n + priceFor(kits.find((k) => k.slug === slug)!, plan), 0);
  const total = boxTotal(subtotal, plan.discountPct);
  const first = nextDeliveryDate(draft.day);

  if (hasBox) {
    return (
      <Screen contentStyle={{ alignItems: "center", paddingTop: 60 }}>
        <Txt size={56}>📦</Txt>
        <Txt w="bold" size={18} center>
          <T k="bx.have" />
        </Txt>
        <Button label={<T k="bx.manage" />} onPress={() => router.replace("/box/manage")} style={{ alignSelf: "stretch" }} />
      </Screen>
    );
  }

  return (
    <Screen>
      <Txt color={C.masalaSoft}>
        <T k="box.body" />
      </Txt>
      <Step title="bx.step1">
        {plans.map((p) => {
          const on = p.slug === plan.slug;
          return (
            <Pressable
              key={p.slug}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              onPress={() => setDraft((d) => ({ ...d, plan: p.slug, picked: d.picked.slice(0, p.kitsPerWeek) }))}
              style={{
                borderWidth: 2,
                borderColor: on ? C.mirchi : C.creamDark,
                backgroundColor: on ? "rgba(184,50,31,0.05)" : C.white,
                borderRadius: radius.md,
                padding: 14,
                flexDirection: "row",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <View>
                <Txt w="black">
                  <L v={p.name} />
                </Txt>
                <Txt size={14}>
                  {p.kitsPerWeek} <T k="bx.kitsweek" /> · {servesLabel(p.serves)}
                </Txt>
              </View>
              <View style={{ backgroundColor: "rgba(47,125,50,0.1)", borderRadius: 8, paddingHorizontal: 8, paddingVertical: 2 }}>
                <Txt w="bold" size={13} color={C.leaf}>
                  {p.discountPct}% <T k="bx.save" />
                </Txt>
              </View>
            </Pressable>
          );
        })}
      </Step>

      <Step title="bx.step2">
        <KitPicker kits={kits} plan={plan} picked={picked} onChange={(p) => setDraft((d) => ({ ...d, picked: p }))} />
      </Step>

      <Step title="bx.step3">
        <Row style={{ flexWrap: "wrap" }}>
          {DELIVERY_DAYS.map((d) => (
            <Chip key={d} on={draft.day === d} onPress={() => setDraft((x) => ({ ...x, day: d }))} label={<T k={`day.${d}` as DictKey} />} />
          ))}
        </Row>
        <Txt size={14}>
          📦 <T k="bx.first" />: <Txt w="bold" size={14}>{formatDay(first)}</Txt>
        </Txt>
      </Step>

      <Card style={{ backgroundColor: C.masala, gap: 6 }}>
        <Txt w="bold" size={13} color={C.haldi}>
          <L v={plan.name} /> · <T k="bx.weekly" />
        </Txt>
        <SumLine label={<><T k="bx.kitsprice" /> ({picked.length}/{plan.kitsPerWeek})</>} value={rupees(subtotal)} color={C.cream} />
        <SumLine label={<><T k="bx.discount" /> ({plan.discountPct}%)</>} value={`−${rupees(subtotal - total)}`} color={C.haldi} />
        <SumLine label={<T k="bx.weekly" />} value={rupees(total)} bold color={C.cream} />
      </Card>

      <Txt w="black" size={18}>
        <T k="bx.step4" />
      </Txt>
      {loading ? null : user ? (
        <StartBox draft={{ ...draft, picked }} plan={plan} total={total} phone={user.phone} />
      ) : (
        <Button label={<>📱 <T k="bx.login" /></>} onPress={() => router.push({ pathname: "/login", params: { next: "/box" } })} />
      )}
    </Screen>
  );
}
