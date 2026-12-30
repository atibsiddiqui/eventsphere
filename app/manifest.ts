import type { MetadataRoute } from "next";

/** Lets phones "Add to Home screen" and open the site like an app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EventSphere", short_name: "EventSphere", description: "Discover, book and host events.",
    start_url: "/", display: "standalone", background_color: "#12052b", theme_color: "#12052b",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
