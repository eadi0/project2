import type { MetadataRoute } from "next";

/** Lets phones install the website like an app ("Add to home screen"). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "MasalaKit — Ek dish, ek kit",
    short_name: "MasalaKit",
    description: "Pre-mixed masala kits for one meal, measured for 1, 2 or 4 people.",
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#FFF7E8",
    theme_color: "#B8321F",
    lang: "en-IN",
    categories: ["food", "shopping"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "All kits", url: "/kits", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "My orders", url: "/orders", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Student box", url: "/student-box", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
  };
}
