import { readFile } from "node:fs/promises";
import { join } from "node:path";

/** Shared pieces for the share images (next/og supports inline styles and flexbox only). */
export const OG_SIZE = { width: 1200, height: 630 };

/** the brand font (Mukta, SIL Open Font License, see fonts/OFL.txt) */
export async function ogOptions() {
  const dir = join(process.cwd(), "src/app/_og/fonts");
  const [regular, extraBold] = await Promise.all([readFile(join(dir, "Mukta-Regular.ttf")), readFile(join(dir, "Mukta-ExtraBold.ttf"))]);
  return {
    ...OG_SIZE,
    fonts: [
      { name: "Mukta", data: regular, weight: 400 as const, style: "normal" as const },
      { name: "Mukta", data: extraBold, weight: 800 as const, style: "normal" as const },
    ],
  };
}

export function OgPacket({ color, label, scale = 1 }: { color: string; label: string; scale?: number }) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "space-between",
        width: 260 * scale,
        height: 360 * scale,
        padding: 24 * scale,
        borderRadius: 28 * scale,
        background: `linear-gradient(160deg, ${color}, #4A2617)`,
        transform: "rotate(-5deg)",
        boxShadow: "0 20px 40px rgba(74,38,23,0.35)",
      }}
    >
      <div style={{ display: "flex", color: "#FCE7A8", fontSize: 22 * scale, fontWeight: 800, letterSpacing: 2 }}>MASALA KIT</div>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          width: 160 * scale,
          height: 160 * scale,
          borderRadius: 999,
          background: "#FFF7E8",
          border: `${10 * scale}px solid #F2A900`,
          color: "#4A2617",
          fontSize: 26 * scale,
          fontWeight: 800,
          padding: 12 * scale,
        }}
      >
        {label}
      </div>
      <div style={{ display: "flex", color: "#FFF7E8", fontSize: 18 * scale }}>masalakit</div>
    </div>
  );
}
