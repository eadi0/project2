import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { Alert, Linking, Platform, View } from "react-native";
import { LangToggle } from "~/components/LangToggle";
import { Button, Card, Row, Screen, Txt } from "~/components/ui";
import { useAuth } from "~/lib/auth";
import { backend } from "~/lib/backend";
import { IS_LIVE, SITE_URL, SUPPORT_WHATSAPP } from "~/lib/config";
import { T, useT } from "~/lib/i18n";
import { C } from "~/lib/theme";

export default function Account() {
  const { user } = useAuth();
  const t = useT();

  const logout = () => {
    if (Platform.OS === "web") {
      backend.signOut();
      return;
    }
    Alert.alert(t("acc.logout.confirm"), undefined, [
      { text: t("app.no"), style: "cancel" },
      { text: t("app.yes"), style: "destructive", onPress: () => backend.signOut() },
    ]);
  };

  return (
    <Screen>
      <Card style={{ gap: 10 }}>
        {user ? (
          <>
            <Txt size={14} color={C.masalaSoft}>
              <T k="acc.signedin" />
            </Txt>
            <Txt w="black" size={22}>
              +91 {user.phone}
            </Txt>
          </>
        ) : (
          <>
            <Txt>
              <T k="acc.guest" />
            </Txt>
            <Button label={<T k="nav.login" />} onPress={() => router.push({ pathname: "/login", params: { next: "/account" } })} />
          </>
        )}
      </Card>

      <Card style={{ gap: 10 }}>
        <Row style={{ justifyContent: "space-between" }}>
          <Txt w="bold">
            <T k="acc.lang" />
          </Txt>
          <LangToggle />
        </Row>
      </Card>

      <View style={{ gap: 10 }}>
        <Button tone="masala" label={<>📦 <T k="acc.box" /></>} onPress={() => router.push(user ? "/box/manage" : "/box")} />
        <Button tone="ghost" label={<>🧾 <T k="acc.orders" /></>} onPress={() => router.push("/orders")} />
        {SUPPORT_WHATSAPP !== "" && (
          <Button tone="ghost" label={<>💬 <T k="acc.help" /></>} onPress={() => Linking.openURL(`https://wa.me/${SUPPORT_WHATSAPP}`)} />
        )}
        <Button tone="ghost" label={<>🌐 <T k="acc.website" /></>} onPress={() => WebBrowser.openBrowserAsync(SITE_URL)} />
        {user && <Button tone="ghost" label={<T k="auth.logout" />} onPress={logout} />}
      </View>

      {!IS_LIVE && (
        <Txt size={13} center color={C.masalaSoft}>
          <T k="auth.demo" />
        </Txt>
      )}
    </Screen>
  );
}
