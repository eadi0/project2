import Image from "next/image";
import type { Kit } from "@/lib/types";

/**
 * CSS-drawn masala packet, used until real product photos exist.
 * Pure markup, so it renders on the server.
 */
export function Packet({ kit, size = "md" }: { kit: Pick<Kit, "name" | "color" | "isVeg">; size?: "md" | "lg" }) {
  const big = size === "lg";
  return (
    <div
      className={`relative mx-auto flex flex-col items-center justify-between overflow-hidden rounded-t-[18px] rounded-b-md shadow-lg ${
        big ? "h-72 w-52 p-5" : "h-40 w-28 p-3"
      }`}
      style={{ background: `linear-gradient(160deg, ${kit.color} 0%, color-mix(in srgb, ${kit.color} 70%, black) 100%)` }}
      aria-hidden="true"
    >
      {/* crimped top seal */}
      <div
        className="absolute inset-x-0 top-0 h-3"
        style={{
          background: "repeating-linear-gradient(90deg, rgb(255 255 255 / .35) 0 4px, transparent 4px 8px)",
        }}
      />
      <div className={`mt-3 font-extrabold tracking-wide text-haldi-soft ${big ? "text-sm" : "text-[9px]"}`}>
        MASALA KIT
      </div>
      <div
        className={`flex items-center justify-center rounded-full bg-cream text-center font-bold leading-tight text-masala ${
          big ? "h-28 w-28 text-base" : "h-16 w-16 text-[10px]"
        }`}
        style={{ boxShadow: `0 0 0 ${big ? 6 : 3}px var(--color-haldi)` }}
      >
        <span className="px-2">{kit.name.en}</span>
      </div>
      <div className={`flex w-full items-center justify-between ${big ? "text-xs" : "text-[8px]"} text-cream/90`}>
        <span>{kit.name.hi}</span>
        <span
          className={`inline-flex items-center justify-center border-2 bg-white ${big ? "h-5 w-5" : "h-3 w-3"} ${
            kit.isVeg ? "border-leaf" : "border-mirchi"
          }`}
        >
          <span className={`rounded-full ${big ? "h-2 w-2" : "h-1 w-1"} ${kit.isVeg ? "bg-leaf" : "bg-mirchi"}`} />
        </span>
      </div>
    </div>
  );
}

const SUPABASE_PUBLIC = `${process.env.NEXT_PUBLIC_SUPABASE_URL ?? "-"}/storage/v1/object/public/`;

/** The kit's photo when it has one, else the drawn packet. */
export function KitVisual({
  kit,
  size = "md",
  priority = false,
}: {
  kit: Pick<Kit, "name" | "color" | "isVeg" | "imageUrl">;
  size?: "md" | "lg";
  priority?: boolean;
}) {
  if (!kit.imageUrl) return <Packet kit={kit} size={size} />;
  const big = size === "lg";
  return (
    <Image
      src={kit.imageUrl}
      alt={`${kit.name.en} masala kit`}
      width={big ? 480 : 240}
      height={big ? 480 : 240}
      sizes={big ? "(min-width: 768px) 480px, 90vw" : "(min-width: 768px) 240px, 45vw"}
      priority={priority}
      // photos from our Supabase bucket go through the image optimiser; any other host is shown as is
      unoptimized={!kit.imageUrl.startsWith(SUPABASE_PUBLIC)}
      className={`mx-auto aspect-square rounded-2xl object-cover shadow-lg ${big ? "w-full max-w-sm" : "h-40 w-40"}`}
    />
  );
}
