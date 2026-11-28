import { defineConfig } from "drizzle-kit";
import { loadEnvLocal } from "./lib/db/load-env";

loadEnvLocal();

export default defineConfig({
  out: "./drizzle",
  schema: "./lib/db/schema/index.ts",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
