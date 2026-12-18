import { Tabs } from "expo-router";
import { Text } from "react-native";
import { useCart } from "@/lib/cart";
import { LangToggle } from "~/components/LangToggle";
import { useT } from "~/lib/i18n";
import { C, F } from "~/lib/theme";

const icon = (emoji: string) =>
  function TabIcon({ focused }: { focused: boolean }) {
    return <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.6 }}>{emoji}</Text>;
  };

/** Thumb-reachable tabs, like the website's bottom bar. */
export default function TabsLayout() {
  const t = useT();
  const { count } = useCart();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.cream },
        headerTintColor: C.masala,
        headerTitleStyle: { fontFamily: F.bold },
        headerShadowVisible: false,
        headerRight: () => <LangToggle />,
        headerRightContainerStyle: { paddingRight: 12 },
        tabBarActiveTintColor: C.mirchi,
        tabBarInactiveTintColor: C.masalaSoft,
        tabBarLabelStyle: { fontFamily: F.semibold, fontSize: 11, lineHeight: 15 },
        tabBarStyle: { backgroundColor: C.white, borderTopColor: C.creamDark },
        sceneStyle: { backgroundColor: C.cream },
      }}
    >
      <Tabs.Screen name="index" options={{ title: "MasalaKit", tabBarLabel: t("nav.home"), tabBarIcon: icon("🏠") }} />
      <Tabs.Screen name="kits" options={{ title: t("catalog.title"), tabBarLabel: t("nav.kits"), tabBarIcon: icon("🧂") }} />
      <Tabs.Screen
        name="cart"
        options={{
          title: t("cart.title"),
          tabBarLabel: t("nav.cart"),
          tabBarIcon: icon("🛒"),
          tabBarBadge: count > 0 ? count : undefined,
          tabBarBadgeStyle: { backgroundColor: C.mirchi, fontFamily: F.bold },
        }}
      />
      <Tabs.Screen name="orders" options={{ title: t("ord.title"), tabBarLabel: t("nav.orders"), tabBarIcon: icon("🧾") }} />
      <Tabs.Screen name="account" options={{ title: t("acc.title"), tabBarLabel: t("nav.account"), tabBarIcon: icon("👤") }} />
    </Tabs>
  );
}
