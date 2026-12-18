import { ImageResponse } from "next/og";
import { getKit, getKits } from "@/lib/catalog";
import { rupees } from "@/lib/format";
import { OG_SIZE, OgPacket, ogOptions } from "../../_og/art";

export const alt = "MasalaKit masala kit";
export const size = OG_SIZE;
export const contentType = "image/png";

export async function generateStaticParams() {
  const kits = await getKits();
  return kits.map((k) => ({ slug: k.slug }));
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const kit = await getKit((await params).slug);
  const from = kit ? Math.min(...kit.variants.map((v) => v.price)) : 0;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", background: "#FFF7E8", fontFamily: "Mukta", padding: 70, alignItems: "center", gap: 70 }}>
        <OgPacket color={kit?.color ?? "#B8321F"} label={kit?.name.en ?? "MasalaKit"} />
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          <div style={{ display: "flex", color: "#B8321F", fontSize: 30, fontWeight: 800 }}>MasalaKit · one meal, measured</div>
          <div style={{ display: "flex", color: "#4A2617", fontSize: 72, fontWeight: 800, lineHeight: 1.05, marginTop: 10 }}>
            {kit?.name.en ?? "Masala kits"}
          </div>
          {kit && <div style={{ display: "flex", color: "#7A5A4A", fontSize: 32, marginTop: 18 }}>{kit.tagline.en}</div>}
          {kit && (
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 34 }}>
              <div style={{ display: "flex", background: "#B8321F", color: "#fff", fontSize: 34, fontWeight: 800, padding: "10px 26px", borderRadius: 999 }}>
                from {rupees(from)}
              </div>
              <div style={{ display: "flex", color: "#4A2617", fontSize: 28 }}>for 1, 2 or 4 people · {kit.cookMinutes} min</div>
            </div>
          )}
        </div>
      </div>
    ),
    await ogOptions(),
  );
}
