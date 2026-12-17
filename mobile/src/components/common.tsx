import { router, usePathname } from "expo-router";
import { useCart } from "@/lib/cart";
import type { Order } from "@/lib/orders";
import { T } from "~/lib/i18n";
import { useAuth } from "~/lib/auth";
import { type DictKey } from "~/lib/i18n";
import { Button, ErrorText, Loading, Screen, Txt } from "./ui";

export function LoginPrompt({ next }: { next: string }) {
  return (
    <Screen contentStyle={{ alignItems: "center", paddingTop: 60 }}>
      <Txt size={56}>🔐</Txt>
      <Txt w="bold" size={18} center>
        <T k="acc.guest" />
      </Txt>
      <Button label={<T k="nav.login" />} onPress={() => router.push({ pathname: "/login", params: { next } })} style={{ alignSelf: "stretch" }} />
    </Screen>
  );
}

export function useReorder() {
  const { add } = useCart();
  return (o: Order) => {
    o.items.forEach((i) => add(i.slug, i.serves, i.qty));
    router.push("/cart");
  };
}

/** Shows a login button until the user signs in; the login sheet closes back onto this screen. */
export function RequireAuth({ children }: { children: (user: { id: string; phone: string }) => React.ReactNode }) {
  const { user, loading } = useAuth();
  const pathname = usePathname();
  if (loading) return <Loading />;
  if (!user) return <LoginPrompt next={pathname} />;
  return <>{children(user)}</>;
}

export function Retry({ error, onRetry }: { error: DictKey; onRetry: () => void }) {
  return (
    <Screen contentStyle={{ alignItems: "center", paddingTop: 60 }}>
      <Txt size={48}>📶</Txt>
      <ErrorText>
        <T k={error} />
      </ErrorText>
      <Button label={<T k="app.retry" />} onPress={onRetry} style={{ alignSelf: "stretch" }} />
    </Screen>
  );
}
