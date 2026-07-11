import { defineConfig } from "prisma/config";

// Prisma 7 ne charge plus .env automatiquement — Node 24 le fait via loadEnvFile.
try {
  process.loadEnvFile(".env");
} catch {
  // .env absent (ex. Vercel) : les variables viennent alors de l'environnement.
}

// L'URL n'est nécessaire que pour migrate/introspect. On ne l'exige donc PAS
// pour `prisma generate` (postinstall) : sur Vercel, DATABASE_URL peut être absente
// au moment du build sans faire échouer le déploiement.
const databaseUrl = process.env.DATABASE_URL;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.mjs",
  },
  ...(databaseUrl ? { datasource: { url: databaseUrl } } : {}),
});
