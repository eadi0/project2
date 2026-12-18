import { useKeepAwake } from "expo-keep-awake";
import { router, Stack, useLocalSearchParams } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { freshQty } from "@/lib/format";
import { COOK_METHODS, type CookMethod } from "@/lib/types";
import { Button, Card, Chip, Row, Screen, Txt } from "~/components/ui";
import { useKit } from "~/lib/catalog";
import { L, T, useLang, useServes, useT } from "~/lib/i18n";
import { C, radius } from "~/lib/theme";

/** Cooking mode: big steps to tick off, screen kept on. Same idea as the website's QR page. */
export default function Recipe() {
  useKeepAwake();
  const params = useLocalSearchParams<{ slug: string; method?: string; serves?: string }>();
  const kit = useKit(params.slug);
  const { lang } = useLang();
  const t = useT();
  const servesLabel = useServes();
  const serves = [1, 2, 4].includes(Number(params.serves)) ? Number(params.serves) : 1;
  const [method, setMethod] = useState<CookMethod>(
    COOK_METHODS.includes(params.method as CookMethod) ? (params.method as CookMethod) : "gas",
  );
  const [done, setDone] = useState<number[]>([]);

  if (!kit) return null;
  const steps = kit.recipe[method];
  const toggle = (i: number) => setDone((d) => (d.includes(i) ? d.filter((x) => x !== i) : [...d, i]));

  return (
    <View style={{ flex: 1, backgroundColor: C.cream }}>
      <Stack.Screen options={{ title: kit.name[lang] }} />
      <Screen>
        <Txt size={13} color={C.masalaSoft}>
          💡 <T k="recipe.awake" />
        </Txt>
        {kit.videoUrl ? (
          <Button tone="masala" label={<>▶ <T k="recipe.watch" /></>} onPress={() => WebBrowser.openBrowserAsync(kit.videoUrl!)} />
        ) : (
          <Txt size={14} color={C.masalaSoft}>
            🎬 <T k="recipe.novideo" />
          </Txt>
        )}
        <Card style={{ gap: 6 }}>
          <Txt w="black" size={18}>
            <T k="kit.youneed" /> ({servesLabel(serves)})
          </Txt>
          {kit.youNeed.map((item, n) => (
            <Row key={n} style={{ justifyContent: "space-between" }}>
              <Txt size={17}>
                <L v={item} />
              </Txt>
              <Txt w="bold" size={17}>
                {freshQty(item, serves, lang)}
              </Txt>
            </Row>
          ))}
        </Card>
        <Row style={{ flexWrap: "wrap" }}>
          {COOK_METHODS.filter((m) => kit.recipe[m].length > 0).map((m) => (
            <Chip
              key={m}
              on={method === m}
              onPress={() => {
                setMethod(m);
                setDone([]);
              }}
              label={t(`method.${m}`)}
            />
          ))}
        </Row>
        <Txt size={14} color={C.masalaSoft}>
          <T k="recipe.tapstep" /> · {done.length}/{steps.length}
        </Txt>
        {steps.map((s, i) => {
          const on = done.includes(i);
          return (
            <Pressable
              key={i}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on }}
              onPress={() => toggle(i)}
              style={{
                flexDirection: "row",
                gap: 12,
                backgroundColor: on ? "rgba(47,125,50,0.1)" : C.white,
                borderRadius: radius.md,
                padding: 16,
                borderWidth: 2,
                borderColor: on ? C.leaf : "transparent",
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: on ? C.leaf : C.mirchi,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Txt w="black" color={C.white}>
                  {on ? "✓" : i + 1}
                </Txt>
              </View>
              <Txt size={20} style={{ flex: 1, opacity: on ? 0.6 : 1 }}>
                <L v={s} />
              </Txt>
            </Pressable>
          );
        })}
        <Button tone="ghost" label={<T k="recipe.buy" />} onPress={() => router.push({ pathname: "/kit/[slug]", params: { slug: kit.slug } })} />
      </Screen>
    </View>
  );
}
