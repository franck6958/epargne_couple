// Remise à zéro des données — À UTILISER AVANT LA MISE EN PRODUCTION.
//
// Usage :
//   node scripts/reset.mjs --yes                 → vide TOUT (comptes inclus). Base vierge.
//   node scripts/reset.mjs --yes --keep-users    → garde les comptes/couples, remet à zéro
//                                                  uniquement épargnes, validations, notifications.
//
// Sans --yes : n'exécute rien (garde-fou anti-accident).
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

try { process.loadEnvFile(".env"); } catch {}

const args = process.argv.slice(2);
const confirmed = args.includes("--yes") || args.includes("-y");
const keepUsers = args.includes("--keep-users");

if (!confirmed) {
  console.error(
    [
      "⚠️  Remise à zéro des données — action IRRÉVERSIBLE.",
      "",
      "Rien n'a été supprimé. Relancez avec --yes pour confirmer :",
      "   npm run db:reset -- --yes                (vide tout, base vierge)",
      "   npm run db:reset -- --yes --keep-users   (garde les comptes, vide l'épargne)",
    ].join("\n")
  );
  process.exit(1);
}

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function main() {
  if (keepUsers) {
    // On conserve users + couples ; on efface les données financières et les notifications.
    await prisma.$executeRawUnsafe(
      'TRUNCATE "validations", "savings_entries", "notifications" RESTART IDENTITY CASCADE;'
    );
    console.log("✅ Données financières remises à zéro (comptes et couples conservés).");
  } else {
    await prisma.$executeRawUnsafe(
      'TRUNCATE "validations", "savings_entries", "notifications", "push_subscriptions", "users", "couples" RESTART IDENTITY CASCADE;'
    );
    console.log("✅ Base entièrement vidée. Prête pour la production.");
    console.log("   Créez vos comptes réels via la page d'inscription.");
  }
}

main()
  .catch((e) => {
    console.error("Échec de la remise à zéro :", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
