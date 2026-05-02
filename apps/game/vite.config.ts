import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  publicDir: "../../assets",
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      manifest: {
        name: "最后一座灯塔",
        short_name: "Lastlight",
        theme_color: "#091114",
        background_color: "#091114",
        display: "standalone"
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,json,ico,svg}"],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024
      }
    })
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          phaser: ["phaser"]
        }
      }
    }
  },
  server: {
    port: 5173
  }
});
