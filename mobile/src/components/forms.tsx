import { useEffect, useRef, useState } from "react";
import { Alert, Platform, Pressable, Switch, View } from "react-native";
import { rupees } from "@/lib/format";
import { validateAddress, type Address, type PaymentMethod } from "@/lib/orders";
import type { Kit, Plan } from "@/lib/types";
import { useAuth } from "~/lib/auth";
import { backend } from "~/lib/backend";
import { L, T, type DictKey } from "~/lib/i18n";
import { C, radius } from "~/lib/theme";
import { VegMark } from "./kit";
import { Card, Chip, Field, Row, Txt, type InputRef } from "./ui";

/** Yes/no question: Alert on phones, window.confirm on the web build. */
export function confirmAsk(message: string, yes: string, no: string): Promise<boolean> {
  if (Platform.OS === "web") return Promise.resolve(window.confirm(message));
  return new Promise((resolve) =>
    Alert.alert("", message, [
      { text: no, style: "cancel", onPress: () => resolve(false) },
      { text: yes, style: "destructive", onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) }),
  );
}

export function RadioCard({
  on,
  onPress,
  disabled,
  children,
}: {
  on: boolean;
  onPress: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={{
        flexDirection: "row",
        gap: 12,
        padding: 14,
        borderRadius: radius.md,
        borderWidth: 2,
        borderColor: on ? C.mirchi : C.creamDark,
        backgroundColor: on ? "rgba(184,50,31,0.05)" : C.white,
        opacity: disabled ? 0.5 : 1,
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: 2,
          borderColor: on ? C.mirchi : C.masalaSoft,
          alignItems: "center",
          justifyContent: "center",
          marginTop: 2,
        }}
      >
        {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.mirchi }} />}
      </View>
      <View style={{ flex: 1, gap: 2 }}>{children}</View>
    </Pressable>
  );
}

const LABELS: Address["label"][] = ["Hostel", "PG", "Home"];
type FieldKey = Exclude<keyof Address, "id" | "label">;

/** Saved addresses + new-address form, as on the website's checkout and student box. */
export function useAddressPicker() {
  const { user } = useAuth();
  const [saved, setSaved] = useState<Address[] | null>(null);
  const [selected, setSelected] = useState("new");
  const [form, setForm] = useState<Address>({ label: "Hostel", name: "", phone: user?.phone ?? "", line1: "", line2: "", city: "", pincode: "" });
  const [saveForLater, setSaveForLater] = useState(true);
  const [invalid, setInvalid] = useState<(keyof Address)[]>([]);
  const refs = useRef<Partial<Record<FieldKey, InputRef | null>>>({});

  useEffect(() => {
    backend.listAddresses().then(
      (list) => {
        setSaved(list);
        if (list[0]?.id) setSelected(list[0].id);
      },
      () => setSaved([]),
    );
  }, []);

  const set = (k: FieldKey) => (v: string) => {
    const clean = k === "phone" || k === "pincode" ? v.replace(/\D/g, "") : v;
    setForm((f) => ({ ...f, [k]: clean }));
    setInvalid((bad) => bad.filter((b) => b !== k));
  };

  async function resolve(): Promise<Address | null> {
    if (selected !== "new") return saved?.find((a) => a.id === selected) ?? null;
    const bad = validateAddress(form);
    if (bad.length) {
      setInvalid(bad);
      refs.current[bad[0] as FieldKey]?.focus();
      return null;
    }
    if (!saveForLater) return form;
    const stored = await backend.saveAddress(form).catch(() => null);
    if (!stored?.id) return form;
    setSaved((list) => [stored, ...(list ?? [])]);
    setSelected(stored.id);
    return stored;
  }

  const field = (k: FieldKey, label: DictKey, extra: React.ComponentProps<typeof Field> | object = {}) => (
    <Field
      ref={(r) => {
        refs.current[k] = r;
      }}
      label={<T k={label} />}
      value={form[k] ?? ""}
      onChangeText={set(k)}
      error={invalid.includes(k)}
      testID={`addr-${k}`}
      {...extra}
    />
  );

  const section = (
    <Card style={{ gap: 10 }}>
      <Txt w="black" size={18}>
        📍 <T k="co.address" />
      </Txt>
      {saved?.map((a) => (
        <RadioCard key={a.id} on={selected === a.id} onPress={() => setSelected(a.id!)}>
          <Txt w="bold">
            {a.name} · <T k={`co.label.${a.label}`} />
          </Txt>
          <Txt size={14}>
            {a.line1}
            {a.line2 ? `, ${a.line2}` : ""}, {a.city} {a.pincode}
          </Txt>
          <Txt size={14}>+91 {a.phone}</Txt>
        </RadioCard>
      ))}
      {saved && saved.length > 0 && (
        <RadioCard on={selected === "new"} onPress={() => setSelected("new")}>
          <Txt w="bold" color={C.mirchi}>
            <T k="co.newaddr" />
          </Txt>
        </RadioCard>
      )}
      {selected === "new" && (
        <View style={{ gap: 10 }}>
          <Row>
            {LABELS.map((l) => (
              <Chip key={l} on={form.label === l} onPress={() => setForm((f) => ({ ...f, label: l }))} label={<T k={`co.label.${l}`} />} />
            ))}
          </Row>
          {field("name", "co.name", { autoComplete: "name", textContentType: "name" })}
          {field("phone", "co.phone", { keyboardType: "phone-pad", maxLength: 10, autoComplete: "tel" })}
          {field("line1", "co.line1", { autoComplete: "street-address" })}
          {field("line2", "co.line2")}
          <Row style={{ alignItems: "flex-start" }}>
            <View style={{ flex: 1 }}>{field("city", "co.city", { autoComplete: "postal-address-locality" })}</View>
            <View style={{ flex: 1 }}>{field("pincode", "co.pincode", { keyboardType: "number-pad", maxLength: 6, autoComplete: "postal-code" })}</View>
          </Row>
          <Row style={{ justifyContent: "space-between" }}>
            <Txt size={14}>
              <T k="co.save" />
            </Txt>
            <Switch value={saveForLater} onValueChange={setSaveForLater} trackColor={{ true: C.mirchi, false: C.creamDark }} thumbColor={C.white} />
          </Row>
        </View>
      )}
    </Card>
  );

  return { section, resolve };
}

/** UPI (Razorpay) or cash on delivery. */
export function PaymentPicker(props: {
  value: PaymentMethod;
  onChange: (m: PaymentMethod) => void;
  codAllowed: boolean;
  codNote?: DictKey;
  children?: React.ReactNode;
}) {
  return (
    <Card style={{ gap: 10 }}>
      <Txt w="black" size={18}>
        💳 <T k="co.payment" />
      </Txt>
      <RadioCard on={props.value === "upi"} disabled={!backend.upiEnabled} onPress={() => props.onChange("upi")}>
        <Txt w="bold">
          <T k="co.upi" />
        </Txt>
        <Txt size={14} color={C.masalaSoft}>
          <T k={backend.upiEnabled ? "co.upi.sub" : "co.upi.off"} />
        </Txt>
      </RadioCard>
      <RadioCard on={props.value === "cod"} disabled={!props.codAllowed} onPress={() => props.onChange("cod")}>
        <Txt w="bold">
          <T k="co.cod" />
        </Txt>
        <Txt size={14} color={C.masalaSoft}>
          <T k={props.codAllowed ? (props.codNote ?? "co.cod.sub") : "co.cod.limit"} />
        </Txt>
      </RadioCard>
      {props.children}
    </Card>
  );
}

export function kitsForPlan(kits: Kit[], plan: Plan) {
  return kits.filter((k) => k.variants.some((v) => v.serves === plan.serves));
}

export function priceFor(kit: Kit, plan: Plan) {
  return kit.variants.find((v) => v.serves === plan.serves)?.price ?? 0;
}

/** Choose exactly plan.kitsPerWeek different kits. */
export function KitPicker(props: { kits: Kit[]; plan: Plan; picked: string[]; onChange: (slugs: string[]) => void }) {
  const { plan, picked } = props;
  const full = picked.length >= plan.kitsPerWeek;
  const toggle = (slug: string) => {
    if (picked.includes(slug)) props.onChange(picked.filter((s) => s !== slug));
    else if (!full) props.onChange([...picked, slug]);
  };
  return (
    <View style={{ gap: 10 }}>
      <Txt w="semibold" size={14}>
        <Txt w="bold" color={full ? C.leaf : C.mirchi}>
          {picked.length}/{plan.kitsPerWeek}
        </Txt>{" "}
        <T k="bx.selected" />
      </Txt>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
        {kitsForPlan(props.kits, plan).map((k) => {
          const on = picked.includes(k.slug);
          return (
            <Pressable
              key={k.slug}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: on, disabled: !on && full }}
              accessibilityLabel={k.name.en}
              disabled={!on && full}
              onPress={() => toggle(k.slug)}
              style={{
                width: "48%",
                flexGrow: 1,
                padding: 12,
                gap: 6,
                borderRadius: radius.md,
                borderWidth: 2,
                borderColor: on ? C.mirchi : C.creamDark,
                backgroundColor: on ? "rgba(184,50,31,0.05)" : C.white,
                opacity: !on && full ? 0.4 : 1,
              }}
            >
              <Row style={{ justifyContent: "space-between" }}>
                <View style={{ width: 28, height: 28, borderRadius: 8, backgroundColor: k.color }} />
                <View
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: 12,
                    borderWidth: on ? 0 : 2,
                    borderColor: C.creamDark,
                    backgroundColor: on ? C.mirchi : "transparent",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  {on && (
                    <Txt w="bold" color={C.white} size={13}>
                      ✓
                    </Txt>
                  )}
                </View>
              </Row>
              <Txt w="bold" size={14}>
                <L v={k.name} />
              </Txt>
              <Row style={{ justifyContent: "space-between" }}>
                <VegMark isVeg={k.isVeg} />
                <Txt size={13} w="semibold" color={C.masalaSoft}>
                  {rupees(priceFor(k, plan))}
                </Txt>
              </Row>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
