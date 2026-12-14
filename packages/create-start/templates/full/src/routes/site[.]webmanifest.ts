import { manifestHandler } from "@fransek/start/seo";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/site.webmanifest")({
  server: {
    handlers: {
      // The files in `public/`, which an app replaces under the same names.
      GET: manifestHandler({
        icons: [
          { src: "/web-app-manifest-192x192.png", sizes: "192x192" },
          { src: "/web-app-manifest-512x512.png", sizes: "512x512" },
          {
            src: "/web-app-manifest-192x192.png",
            sizes: "192x192",
            purpose: "maskable",
          },
          {
            src: "/web-app-manifest-512x512.png",
            sizes: "512x512",
            purpose: "maskable",
          },
        ],
      }),
    },
  },
});
