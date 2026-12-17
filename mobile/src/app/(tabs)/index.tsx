import { Link, router } from "expo-router";
import { View } from "react-native";
import { KitCard, Packet } from "~/components/kit";
import { Button, Card, Row, Screen, Txt } from "~/components/ui";
import { useCatalog } from "~/lib/catalog";
import { IS_LIVE } from "~/lib/config";
import { T } from "~/lib/i18n";
import { C, radius } from "~/lib/theme";

export default function Home() {
  const { kits, refreshing, refresh } = useCatalog();
  const best = kits.filter((k) => k.bestseller).slice(0, 4);
  return (
    <Screen refreshing={refreshing} onRefresh={IS_LIVE ? refresh : undefined}>
      <View style={{ backgroundColor: C.haldiSoft, borderRadius: radius.lg, padding: 20, gap: 12 }}>
        <Txt w="bold" size={13} color={C.mirchi}>
          <T k="brand.tagline" />
        </Txt>
        <Txt w="black" size={28} style={{ lineHeight: 34 }}>
          <T k="hero.title" />
        </Txt>
        <Txt color={C.masalaSoft}>
          <T k="hero.sub" />
        </Txt>
        <Row style={{ flexWrap: "wrap" }}>
          {(["hero.badge1", "hero.badge2", "hero.badge3"] as const).map((k) => (
            <View key={k} style={{ backgroundColor: C.white, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 2 }}>
              <Txt size={12} w="semibold">
                ✓ <T k={k} />
              </Txt>
            </View>
          ))}
        </Row>
        {kits.length >= 3 && (
          <Row style={{ justifyContent: "center", gap: 14, paddingVertical: 6 }}>
            {kits.slice(0, 3).map((k) => (
              <Packet key={k.slug} kit={k} size={62} />
            ))}
          </Row>
        )}
        <Button label={<T k="hero.cta" />} onPress={() => router.push("/kits")} />
        <Button label={<T k="hero.cta2" />} tone="ghost" onPress={() => router.push("/box")} />
      </View>

      <Txt w="black" size={22}>
        <T k="how.title" />
      </Txt>
      {([1, 2, 3] as const).map((n) => (
        <Card key={n} style={{ flexDirection: "row", gap: 12, alignItems: "flex-start" }}>
          <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: C.mirchi, alignItems: "center", justifyContent: "center" }}>
            <Txt w="black" color={C.white}>
              {n}
            </Txt>
          </View>
          <View style={{ flex: 1 }}>
            <Txt w="bold">
              <T k={`how.${n}.t`} />
            </Txt>
            <Txt size={14} color={C.masalaSoft}>
              <T k={`how.${n}.d`} />
            </Txt>
          </View>
        </Card>
      ))}

      <Row style={{ justifyContent: "space-between", marginTop: 6 }}>
        <Txt w="black" size={22}>
          <T k="best.title" />
        </Txt>
        <Link href="/kits">
          <Txt w="bold" color={C.mirchi}>
            <T k="best.all" /> →
          </Txt>
        </Link>
      </Row>
      {Array.from({ length: Math.ceil(best.length / 2) }, (_, i) => (
        <Row key={i} style={{ alignItems: "stretch", gap: 12 }}>
          {best.slice(i * 2, i * 2 + 2).map((k) => (
            <KitCard key={k.slug} kit={k} />
          ))}
          {best.length % 2 === 1 && i === Math.floor(best.length / 2) && <View style={{ flex: 1 }} />}
        </Row>
      ))}

      <View style={{ backgroundColor: C.masala, borderRadius: radius.lg, padding: 20, gap: 10 }}>
        <Txt w="bold" size={13} color={C.haldi}>
          📦 <T k="box.price" />
        </Txt>
        <Txt w="black" size={22} color={C.cream}>
          <T k="box.title" />
        </Txt>
        <Txt color="rgba(255,247,232,0.85)">
          <T k="box.body" />
        </Txt>
        <Button label={<T k="box.cta" />} tone="haldi" onPress={() => router.push("/box")} />
      </View>

      <Card>
        <Txt w="black" size={18}>
          <T k="story.title" />
        </Txt>
        <Txt color={C.masalaSoft}>
          <T k="story.body" />
        </Txt>
      </Card>
      <Txt center size={13} color={C.masalaSoft}>
        <T k="footer.made" />
      </Txt>
    </Screen>
  );
}
