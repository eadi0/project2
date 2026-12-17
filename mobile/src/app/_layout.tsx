import {
  Mukta_400Regular,
  Mukta_600SemiBold,
  Mukta_700Bold,
  Mukta_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/mukta";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { CartProvider } from "@/lib/cart";
import { LangToggle } from "~/components/LangToggle";
import { AuthProvider } from "~/lib/auth";
import { CatalogProvider } from "~/lib/catalog";
import { LanguageProvider, useT } from "~/lib/i18n";
import { PaymentProvider } from "~/lib/payment";
import { C, F } from "~/lib/theme";

SplashScreen.preventAutoHideAsync();

function AppStack() {
  const t = useT();
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: C.cream },
        headerTintColor: C.masala,
        headerTitleStyle: { fontFamily: F.bold },
        headerShadowVisible: false,
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: C.cream },
        headerRight: () => <LangToggle />,
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="kit/[slug]" options={{ title: "" }} />
      <Stack.Screen name="recipe/[slug]" options={{ title: t("recipe.cookmode") }} />
      <Stack.Screen name="checkout" options={{ title: t("co.title") }} />
      <Stack.Screen name="login" options={{ title: t("auth.title"), presentation: "modal" }} />
      <Stack.Screen name="order/[id]" options={{ title: t("ord.track") }} />
      <Stack.Screen name="box/index" options={{ title: t("box.title") }} />
      <Stack.Screen name="box/manage" options={{ title: t("bxm.title") }} />
      <Stack.Screen name="pay" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [loaded, error] = useFonts({ Mukta_400Regular, Mukta_600SemiBold, Mukta_700Bold, Mukta_800ExtraBold });
  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync();
  }, [loaded, error]);
  if (!loaded && !error) return null;

  return (
    <LanguageProvider>
      <AuthProvider>
        <CatalogProvider>
          <CartProvider>
            <PaymentProvider>
              <StatusBar style="dark" />
              <AppStack />
            </PaymentProvider>
          </CartProvider>
        </CatalogProvider>
      </AuthProvider>
    </LanguageProvider>
  );
}
