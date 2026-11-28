import { defineConfig } from "vitest/config";
import path from "path";
import { loadEnvLocal } from "./lib/db/load-env";

loadEnvLocal();

export default defineConfig({
  test: {
    environment: "node",
    testTimeout: 30_000,
    hookTimeout: 30_000,
    fileParallelism: false,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
