import { router } from "expo-router";
import { useEffect } from "react";
import { Loading } from "~/components/ui";

/**
 * masalakit://pay?status=... lands here when the payment browser sheet hands
 * control back (Android sometimes opens the link as a new route). The payment
 * provider already read the status, so just go back to where we were.
 */
export default function PayReturn() {
  useEffect(() => {
    if (router.canGoBack()) router.back();
    else router.replace("/orders");
  }, []);
  return <Loading />;
}
