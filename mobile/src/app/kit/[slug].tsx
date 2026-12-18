import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { useCart } from "@/lib/cart";
import { discountPct, freshQty, rupees } from "@/lib/format";
import { COOK_METHODS, type CookMethod, type Serves } from "@/lib/types";
import { KitVisual, Spice, VegMark } from "~/components/kit";
import { Button, Card, Chip, Row, Screen, Txt } from "~/components/ui";
import { useKit } from "~/lib/catalog";
import { L, T, useLang, useServes, useT } from "~/lib/i18n";
import { C, radius } from "~/lib/theme";

const ICON: Record<CookMethod, string> = { gas: "🔥", induction: "⚡", cooker: "🫕" };

export default function KitScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const kit = useKit(slug);
  const { add } = useCart();
  const { lang } = useLang();
  const t = useT();
  const servesLabel = useServes();
  const [serves, setServes] = useState<Serves>(1);
  const [method, setMethod] = useState<CookMethod>("gas");
  const [added, setAdded] = useState(false);

  if (!kit) {
    return (
      <Screen contentStyle={{ alignItems: "center", paddingTop: 60 }}>
        <Txt size={56}>🍲</Txt>
        <Txt w="bold" size={18}>
          <T k="ord.notfound" />
        </Txt>
        <Button label={<T k="best.all" />} onPress={() => router.replace("/kits")} />
      </Screen>
    );
  }

  const variant = kit.variants.find((v) => v.serves === serves) ?? kit.variants[0];
  const off = discountPct(variant.price, variant.mrp);

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <Stack.Screen options={{ title: kit.name[lang] }} />
      <Screen>
        <View style={{ alignItems: "center", backgroundColor: C.haldiSoft, borderRadius: radius.lg, paddingVertical: 28 }}>
          <KitVisual kit={kit} size={160} />
        </View>
        <Row style={{ flexWrap: "wrap", gap: 12 }}>
          <VegMark isVeg={kit.isVeg} />
          <Spice level={kit.spice} />
          <Txt size={13}>
            ⏱ {kit.cookMinutes} <T k="kit.mins" />
          </Txt>
        </Row>
        <View>
          <Txt w="black" size={28}>
            <L v={kit.name} />
          </Txt>
          <Txt w="semibold" color={C.mirchi}>
            <L v={kit.tagline} />
          </Txt>
        </View>
        <Txt color={C.masalaSoft}>
          <L v={kit.description} />
        </Txt>

        <Txt w="bold">
          <T k="kit.serves" />
        </Txt>
        <Row accessibilityRole="radiogroup" style={{ flexWrap: "wrap" }}>
          {kit.variants.map((v) => (
            <Chip key={v.serves} on={serves === v.serves} onPress={() => setServes(v.serves)} label={`${"👤".repeat(v.serves)} ${rupees(v.price)}`} />
          ))}
        </Row>
        <Row>
          <Txt w="black" size={30}>
            {rupees(variant.price)}
          </Txt>
          {off > 0 && (
            <>
              <Txt color={C.masalaSoft} style={{ textDecorationLine: "line-through" }}>
                {rupees(variant.mrp)}
              </Txt>
              <Txt w="bold" color={C.leaf}>
                {off}% <T k="kit.off" />
              </Txt>
            </>
          )}
        </Row>
        <Txt size={13} color={C.masalaSoft}>
          {servesLabel(serves)}
        </Txt>

        <Card style={{ gap: 6 }}>
          <Txt w="black" size={18}>
            <T k="kit.inside" />
          </Txt>
          {kit.inside.map((i, n) => (
            <Txt key={n}>
              • <L v={i} />
            </Txt>
          ))}
        </Card>

        <Card style={{ gap: 6 }}>
          <Txt w="black" size={18}>
            <T k="kit.youneed" /> ({servesLabel(serves)})
          </Txt>
          {kit.youNeed.map((item, n) => (
            <Row key={n} style={{ justifyContent: "space-between" }}>
              <Txt>
                <L v={item} />
              </Txt>
              <Txt w="bold">{freshQty(item, serves, lang)}</Txt>
            </Row>
          ))}
        </Card>

        <Card style={{ gap: 10 }}>
          <Txt w="black" size={18}>
            <T k="kit.recipe" />
          </Txt>
          <Row style={{ flexWrap: "wrap" }}>
            {COOK_METHODS.filter((m) => kit.recipe[m].length > 0).map((m) => (
              <Chip key={m} on={method === m} onPress={() => setMethod(m)} label={<>{ICON[m]} {t(`method.${m}`)}</>} />
            ))}
          </Row>
          {kit.recipe[method].map((s, n) => (
            <Row key={n} style={{ alignItems: "flex-start" }}>
              <Txt w="black" color={C.mirchi}>
                {n + 1}.
              </Txt>
              <Txt style={{ flex: 1 }}>
                <L v={s} />
              </Txt>
            </Row>
          ))}
          <Button
            tone="masala"
            label={<>👩‍🍳 <T k="kit.openrecipe" /></>}
            onPress={() => router.push({ pathname: "/recipe/[slug]", params: { slug: kit.slug, method, serves: String(serves) } })}
          />
        </Card>
      </Screen>
      <View style={{ padding: 16, borderTopWidth: 1, borderTopColor: C.creamDark, backgroundColor: C.cream, gap: 8 }}>
        {added ? (
          <Row>
            <Button tone="ghost" style={{ flex: 1 }} label={<>✓ <T k="kit.added" /></>} onPress={() => add(kit.slug, serves)} />
            <Button style={{ flex: 1 }} label={<T k="cart.checkout" />} onPress={() => router.push("/cart")} />
          </Row>
        ) : (
          <Button
            label={<>{t("kit.add")} · {rupees(variant.price)}</>}
            onPress={() => {
              add(kit.slug, serves);
              setAdded(true);
            }}
          />
        )}
      </View>
    </View>
  );
}
