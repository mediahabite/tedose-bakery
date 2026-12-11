import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  // The CLI (migrate, db push, studio) uses the session-mode pooler. The app
  // connects through the transaction pooler instead, see src/lib/db.ts.
  datasource: {
    url: env("DIRECT_URL"),
  },
});
