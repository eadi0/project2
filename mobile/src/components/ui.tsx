import { forwardRef } from "react";
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  View,
  type PressableProps,
  type ScrollViewProps,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type ViewProps,
  type ViewStyle,
} from "react-native";
import { C, F, radius } from "~/lib/theme";

type Weight = "regular" | "semibold" | "bold" | "black";

/** All text goes through this, so Mukta (English + Hindi) is used everywhere. */
export function Txt({
  w = "regular",
  size = 16,
  color = C.masala,
  center,
  style,
  ...rest
}: TextProps & { w?: Weight; size?: number; color?: string; center?: boolean }) {
  return (
    <Text
      {...rest}
      style={[
        { fontFamily: F[w], fontSize: size, lineHeight: Math.round(size * 1.35), color },
        center && { textAlign: "center" },
        style,
      ]}
    />
  );
}

type Tone = "mirchi" | "masala" | "leaf" | "ghost" | "haldi";
const TONES: Record<Tone, { bg: string; fg: string; border?: string }> = {
  mirchi: { bg: C.mirchi, fg: C.white },
  masala: { bg: C.masala, fg: C.cream },
  leaf: { bg: C.leaf, fg: C.white },
  haldi: { bg: C.haldi, fg: C.masala },
  ghost: { bg: "transparent", fg: C.masala, border: "rgba(74,38,23,0.25)" },
};

export function Button({
  label,
  tone = "mirchi",
  busy,
  small,
  style,
  disabled,
  ...rest
}: PressableProps & { label: React.ReactNode; tone?: Tone; busy?: boolean; small?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = TONES[tone];
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={off}
      {...rest}
      style={({ pressed }) => [
        {
          backgroundColor: t.bg,
          borderColor: t.border ?? t.bg,
          borderWidth: 2,
          borderRadius: radius.pill,
          paddingVertical: small ? 8 : 14,
          paddingHorizontal: small ? 14 : 20,
          alignItems: "center",
          justifyContent: "center",
          flexDirection: "row",
          gap: 8,
          opacity: off ? 0.5 : pressed ? 0.85 : 1,
          minHeight: small ? 40 : 52,
        },
        style,
      ]}
    >
      {busy && <ActivityIndicator color={t.fg} size="small" />}
      <Txt w="bold" size={small ? 14 : 17} color={t.fg}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View
      style={[
        {
          backgroundColor: C.white,
          borderRadius: radius.md,
          padding: 16,
          shadowColor: C.masala,
          shadowOpacity: 0.06,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 1,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** a pill-shaped choice (filter, size, delivery day) */
export function Chip({
  label,
  on,
  onPress,
  style,
  disabled,
}: {
  label: React.ReactNode;
  on: boolean;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: on, disabled }}
      onPress={onPress}
      disabled={disabled}
      style={[
        {
          borderWidth: 2,
          borderColor: on ? C.masala : C.creamDark,
          backgroundColor: on ? C.masala : C.white,
          borderRadius: radius.pill,
          paddingVertical: 8,
          paddingHorizontal: 16,
          opacity: disabled ? 0.4 : 1,
        },
        style,
      ]}
    >
      <Txt w="bold" size={14} color={on ? C.cream : C.masala}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** a scrolling page with cream background and optional pull-to-refresh */
export function Screen({
  children,
  refreshing,
  onRefresh,
  contentStyle,
  ...rest
}: ScrollViewProps & { refreshing?: boolean; onRefresh?: () => void; contentStyle?: StyleProp<ViewStyle> }) {
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: C.cream }}
      contentContainerStyle={[{ padding: 16, gap: 14, paddingBottom: 40 }, contentStyle]}
      keyboardShouldPersistTaps="handled"
      refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={C.mirchi} /> : undefined}
      {...rest}
    >
      {children}
    </ScrollView>
  );
}

export type InputRef = React.ComponentRef<typeof TextInput>;

export const Field = forwardRef<InputRef, TextInputProps & { label: React.ReactNode; error?: boolean }>(function Field(
  { label, error, style, ...rest },
  ref,
) {
  return (
    <View style={{ gap: 4 }}>
      <Txt w="semibold" size={14}>
        {label}
      </Txt>
      <TextInput
        ref={ref}
        placeholderTextColor={C.masalaSoft}
        {...rest}
        style={[
          {
            borderWidth: 2,
            borderColor: error ? C.mirchi : C.creamDark,
            backgroundColor: C.white,
            borderRadius: 12,
            paddingHorizontal: 12,
            paddingVertical: 10,
            fontFamily: F.regular,
            fontSize: 17,
            color: C.masala,
          },
          style,
        ]}
      />
    </View>
  );
});

export function ErrorText({ children }: { children: React.ReactNode }) {
  if (!children) return null;
  return (
    <View accessibilityRole="alert" style={{ backgroundColor: "rgba(184,50,31,0.1)", borderRadius: 12, padding: 12 }}>
      <Txt w="semibold" color={C.mirchi}>
        {children}
      </Txt>
    </View>
  );
}

export function Row({ children, style, ...rest }: ViewProps) {
  return (
    <View style={[{ flexDirection: "row", alignItems: "center", gap: 8 }, style]} {...rest}>
      {children}
    </View>
  );
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 40, backgroundColor: C.cream }}>
      <ActivityIndicator color={C.mirchi} size="large" />
    </View>
  );
}

/** a line in a price summary */
export function SumLine({ label, value, bold, color }: { label: React.ReactNode; value: string; bold?: boolean; color?: string }) {
  return (
    <Row style={{ justifyContent: "space-between" }}>
      <Txt w={bold ? "black" : "regular"} size={bold ? 18 : 15} color={color}>
        {label}
      </Txt>
      <Txt w={bold ? "black" : "semibold"} size={bold ? 18 : 15} color={color}>
        {value}
      </Txt>
    </Row>
  );
}
