// Applique les migrations Prisma en attente avant le build.
// Ignoré silencieusement si DATABASE_URL est absente (ex. build sans base configurée) —
// même logique que prisma.config.ts, pour ne jamais faire échouer le build Vercel.
import { execSync } from "node:child_process";

try { process.loadEnvFile(".env"); } catch {}

if (!process.env.DATABASE_URL) {
  console.log("[migrate] DATABASE_URL absente — migration ignorée.");
  process.exit(0);
}

try {
  execSync("npx prisma migrate deploy", { stdio: "inherit" });
} catch (e) {
  console.error("[migrate] Échec de l'application des migrations :", e.message);
  process.exit(1);
}
