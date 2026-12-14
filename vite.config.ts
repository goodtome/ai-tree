import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { localUsage } from "./localUsage.ts";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: "garden-local-usage",
      configureServer(server) {
        server.middlewares.use(localUsage());
      },
      configurePreviewServer(server) {
        server.middlewares.use(localUsage());
      },
    },
  ],
});
