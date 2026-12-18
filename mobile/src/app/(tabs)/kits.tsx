import { useState } from "react";
import { View } from "react-native";
import { KitCard } from "~/components/kit";
import { Chip, Row, Screen, Txt } from "~/components/ui";
import { useCatalog } from "~/lib/catalog";
import { IS_LIVE } from "~/lib/config";
import { T } from "~/lib/i18n";
import { C } from "~/lib/theme";

type Filter = "all" | "veg" | "nonveg";

export default function Kits() {
  const { kits, stale, refreshing, refresh } = useCatalog();
  const [filter, setFilter] = useState<Filter>("all");
  const shown = kits.filter((k) => filter === "all" || (filter === "veg") === k.isVeg);
  return (
    <Screen refreshing={refreshing} onRefresh={IS_LIVE ? refresh : undefined}>
      <Txt color={C.masalaSoft}>
        <T k="catalog.sub" />
      </Txt>
      {stale && IS_LIVE && !refreshing && (
        <Txt size={13} color={C.mirchi}>
          <T k="app.offline" />
        </Txt>
      )}
      <Row accessibilityRole="radiogroup">
        {(["all", "veg", "nonveg"] as const).map((f) => (
          <Chip key={f} on={filter === f} onPress={() => setFilter(f)} label={<T k={`filter.${f}`} />} />
        ))}
      </Row>
      {Array.from({ length: Math.ceil(shown.length / 2) }, (_, i) => (
        <Row key={i} style={{ alignItems: "stretch", gap: 12 }}>
          {shown.slice(i * 2, i * 2 + 2).map((k) => (
            <KitCard key={k.slug} kit={k} />
          ))}
          {i * 2 + 1 >= shown.length && <View style={{ flex: 1 }} />}
        </Row>
      ))}
    </Screen>
  );
}
