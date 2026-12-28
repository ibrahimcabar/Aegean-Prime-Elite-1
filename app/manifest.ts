
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Velora Prime Elite | Global Real Estate",
    short_name: "Velora",
    description:
      "Discover exceptional luxury properties and international real estate investment opportunities.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#102E24",
    theme_color: "#102E24",
    lang: "en",
    categories: ["business", "lifestyle"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
