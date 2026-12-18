import { ImageResponse } from "next/og";
import { getKits } from "@/lib/catalog";
import { rupees } from "@/lib/format";
import { OG_SIZE, OgPacket, ogOptions } from "./_og/art";

export const alt = "MasalaKit — pre-mixed masala kits, one packet for one meal";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image() {
  const kits = await getKits();
  const from = Math.min(...kits.flatMap((k) => k.variants.map((v) => v.price)));
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#FFF7E8", fontFamily: "Mukta", padding: 70, alignItems: "center", gap: 60 }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", color: "#B8321F", fontSize: 34, fontWeight: 800 }}>Ek dish, ek kit</div>
          <div style={{ display: "flex", color: "#4A2617", fontSize: 76, fontWeight: 800, lineHeight: 1.05, marginTop: 12 }}>
            Perfect masala. Exact quantity. Every time.
          </div>
          <div style={{ display: "flex", color: "#7A5A4A", fontSize: 30, marginTop: 24, lineHeight: 1.2 }}>
            For hostels, PGs &amp; first kitchens · from {rupees(from)}
          </div>
        </div>
        <div style={{ display: "flex", gap: 20 }}>
          <OgPacket color="#E0712C" label="Paneer Butter" scale={0.9} />
          <OgPacket color="#8E2A1B" label="Mutton Curry" scale={0.9} />
        </div>
      </div>
    ),
    await ogOptions(),
  );
}
