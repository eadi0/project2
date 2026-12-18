import { router } from "expo-router";
import { Image, Pressable, View } from "react-native";
import { discountPct, rupees } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/orders";
import type { Kit } from "@/lib/types";
import { L, T, useT } from "~/lib/i18n";
import { C, radius } from "~/lib/theme";
import { Row, Txt } from "./ui";

/** the masala packet, drawn (no photos yet), like the website's CSS packet */
export function Packet({ kit, size = 90 }: { kit: Kit; size?: number }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size * 1.25,
        backgroundColor: kit.color,
        borderRadius: size * 0.12,
        padding: size * 0.08,
        justifyContent: "space-between",
        transform: [{ rotate: "-3deg" }],
        shadowColor: C.masala,
        shadowOpacity: 0.25,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
      }}
    >
      <View style={{ height: size * 0.06, borderRadius: 4, backgroundColor: "rgba(255,255,255,0.35)" }} />
      <View style={{ backgroundColor: C.cream, borderRadius: size * 0.08, padding: size * 0.06 }}>
        <Txt w="black" size={Math.max(9, size * 0.12)} numberOfLines={2} center>
          <L v={kit.name} />
        </Txt>
      </View>
      <Txt w="black" size={Math.max(8, size * 0.1)} color={C.cream} center>
        MASALAKIT
      </Txt>
    </View>
  );
}

/** the kit's photo when it has one, else the drawn packet */
export function KitVisual({ kit, size = 90 }: { kit: Kit; size?: number }) {
  if (!kit.imageUrl) return <Packet kit={kit} size={size} />;
  const side = size * 1.25;
  return (
    <Image
      source={{ uri: kit.imageUrl }}
      accessibilityLabel={`${kit.name.en} masala kit`}
      style={{ width: side, height: side, borderRadius: radius.md, backgroundColor: C.creamDark }}
      resizeMode="cover"
    />
  );
}

export function VegMark({ isVeg }: { isVeg: boolean }) {
  const color = isVeg ? C.leaf : C.mirchi;
  return (
    <Row style={{ gap: 4 }}>
      <View style={{ width: 16, height: 16, borderWidth: 2, borderColor: color, alignItems: "center", justifyContent: "center", borderRadius: 3 }}>
        <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color }} />
      </View>
      <Txt size={13} w="semibold" color={color}>
        <T k={isVeg ? "kit.veg" : "kit.nonveg"} />
      </Txt>
    </Row>
  );
}

export function Spice({ level }: { level: number }) {
  const t = useT();
  return (
    <Txt size={13} accessibilityLabel={`${t("kit.spice")} ${level}/3`}>
      {"🌶️".repeat(level)}
      <Txt size={13} color="rgba(74,38,23,0.25)">
        {"🌶️".repeat(3 - level)}
      </Txt>
    </Txt>
  );
}

export function KitCard({ kit }: { kit: Kit }) {
  const from = kit.variants[0];
  const off = discountPct(from.price, from.mrp);
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => router.push({ pathname: "/kit/[slug]", params: { slug: kit.slug } })}
      style={({ pressed }) => ({
        flex: 1,
        backgroundColor: C.white,
        borderRadius: radius.md,
        padding: 12,
        gap: 8,
        opacity: pressed ? 0.9 : 1,
      })}
    >
      <View style={{ alignItems: "center", backgroundColor: C.haldiSoft, borderRadius: 12, paddingVertical: 14 }}>
        <KitVisual kit={kit} size={64} />
        {kit.bestseller && (
          <View style={{ position: "absolute", top: 6, left: 6, backgroundColor: C.mirchi, borderRadius: radius.pill, paddingHorizontal: 8 }}>
            <Txt size={11} w="bold" color={C.white}>
              ⭐
            </Txt>
          </View>
        )}
      </View>
      <Txt w="bold" size={15} numberOfLines={2}>
        <L v={kit.name} />
      </Txt>
      <Row style={{ justifyContent: "space-between" }}>
        <VegMark isVeg={kit.isVeg} />
        <Txt size={12} color={C.masalaSoft}>
          ⏱ {kit.cookMinutes} <T k="kit.mins" />
        </Txt>
      </Row>
      <Row>
        <Txt size={12} color={C.masalaSoft}>
          <T k="kit.from" />
        </Txt>
        <Txt w="black" size={17}>
          {rupees(from.price)}
        </Txt>
        {off > 0 && (
          <Txt size={12} w="bold" color={C.leaf}>
            {off}% <T k="kit.off" />
          </Txt>
        )}
      </Row>
    </Pressable>
  );
}

const STATUS_STYLE: Record<OrderStatus, { bg: string; fg: string }> = {
  placed: { bg: C.haldiSoft, fg: C.masala },
  confirmed: { bg: C.haldiSoft, fg: C.masala },
  packed: { bg: C.haldi, fg: C.masala },
  shipped: { bg: C.haldi, fg: C.masala },
  out_for_delivery: { bg: C.mirchi, fg: C.white },
  delivered: { bg: C.leaf, fg: C.white },
  cancelled: { bg: "rgba(74,38,23,0.1)", fg: C.masalaSoft },
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const s = STATUS_STYLE[status];
  return (
    <View style={{ backgroundColor: s.bg, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 2 }}>
      <Txt size={12} w="bold" color={s.fg}>
        <T k={`st.${status}`} />
      </Txt>
    </View>
  );
}

export function PaymentBadge({ order }: { order: Order }) {
  if (order.paymentMethod === "cod" && order.paymentStatus !== "paid") {
    return (
      <Txt size={12} w="semibold" color={C.masalaSoft}>
        💵 <T k="ps.cod" />
      </Txt>
    );
  }
  const paid = order.paymentStatus === "paid";
  return (
    <Txt size={12} w="semibold" color={paid ? C.leaf : C.mirchi}>
      {paid ? "✓" : "⚠"} <T k={`ps.${order.paymentStatus}`} />
    </Txt>
  );
}

export function QtyStepper({ qty, onChange, label }: { qty: number; onChange: (n: number) => void; label: string }) {
  const btn = (text: string, d: number, a11y: string) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y}
      onPress={() => onChange(qty + d)}
      style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: C.creamDark, alignItems: "center", justifyContent: "center" }}
    >
      <Txt w="black" size={18}>
        {text}
      </Txt>
    </Pressable>
  );
  return (
    <Row>
      {btn("−", -1, `${label} −1`)}
      <Txt w="black" size={17} style={{ minWidth: 22, textAlign: "center" }}>
        {qty}
      </Txt>
      {btn("+", 1, `${label} +1`)}
    </Row>
  );
}
