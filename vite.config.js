import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",

      devOptions: {
        enabled: true,
      },

      strategies: "injectManifest",
      srcDir: "src",
      filename: "sw.js",
      includeAssets: ["logo.png", "icon-192.png", "icon-512.png"],

      manifest: {
        name: "TrackYourDay",
        short_name: "TrackYourDay",
        description: "A simple daily habit and task tracker",
        theme_color: "#1B2A4A",
        background_color: "#1B2A4A",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
        ],
      },

      injectManifest: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
      },
    }),
  ],
});
