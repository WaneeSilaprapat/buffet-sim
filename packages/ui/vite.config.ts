import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@buffet/shared":    resolve(__dirname, "../shared/index.ts"),
      "@buffet/sim-engine": resolve(__dirname, "../sim-engine/simulation.ts"),
      "@buffet/analytics": resolve(__dirname, "../analytics/pnl.ts"),
    },
  },
  server: {
    port: 5173,
  },
  worker: {
    format: "es",
  },
  build: {
    target: "esnext",
  },
});
