import { defineConfig, env } from "prisma/config";

// Prisma 7 ne charge plus .env automatiquement — Node 24 le fait via loadEnvFile.
try {
  process.loadEnvFile(".env");
} catch {
  // .env absent : les variables doivent alors déjà être dans l'environnement.
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.mjs",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
