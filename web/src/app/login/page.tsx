import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Login" };

export default function Page() {
  return <ComingSoon title="nav.login" icon="📱" />;
}
