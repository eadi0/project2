"use client";

import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";

/**
 * QR that opens /recipe/[slug]. The same URL is printed on the physical packet.
 * Uses NEXT_PUBLIC_SITE_URL when set (production), otherwise the current origin.
 */
export function RecipeQR({ slug }: { slug: string }) {
  const [origin, setOrigin] = useState(process.env.NEXT_PUBLIC_SITE_URL ?? "");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- window is only available after mount
    if (!origin) setOrigin(window.location.origin);
  }, [origin]);

  if (!origin) return <div className="h-[120px] w-[120px] rounded-lg bg-cream-dark" />;
  return (
    <QRCodeSVG
      value={`${origin}/recipe/${slug}?ref=qr`}
      size={120}
      fgColor="#4a2617"
      bgColor="#ffffff"
      level="M"
      marginSize={1}
      title="Recipe QR code"
    />
  );
}
