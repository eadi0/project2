import type { Metadata } from "next";
import { ComingSoon } from "@/components/ComingSoon";

export const metadata: Metadata = { title: "Student Box" };

export default function Page() {
  return <ComingSoon title="box.title" icon="📦" />;
}
