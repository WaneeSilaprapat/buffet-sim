import { defineConfig } from "vitest/config";
import { resolve } from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@buffet/shared": resolve(__dirname, "packages/shared/index.ts"),
    },
  },
  test: {
    include: ["packages/**/__tests__/**/*.test.ts"],
    globals: true,
    environment: "node",
    coverage: {
      provider: "v8",
      include: ["packages/shared/**/*.ts"],
      exclude: ["**/__tests__/**", "**/index.ts"],
    },
  },
});
