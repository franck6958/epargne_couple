// Seed de démonstration : un couple, deux comptes, quelques épargnes.
// Idempotent : ne fait rien si le compte de démo existe déjà.
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";

try { process.loadEnvFile(".env"); } catch {}

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const DAY = 24 * 60 * 60 * 1000;

async function main() {
  const demoEmail = "franck@example.com";
  if (await prisma.user.findUnique({ where: { email: demoEmail } })) {
    console.log("Seed déjà appliqué — rien à faire.");
    return;
  }

  const passwordHash = await bcrypt.hash("password123", 10);
  const couple = await prisma.couple.create({ data: { inviteCode: "AB2CD3" } });

  const franck = await prisma.user.create({
    data: { name: "Franck", email: demoEmail, passwordHash, coupleId: couple.id },
  });
  const monique = await prisma.user.create({
    data: { name: "Monique", email: "monique@example.com", passwordHash, coupleId: couple.id },
  });

  const now = Date.now();
  // [déclarant, valideur|null, montant, note, jours dans le passé, statut]
  const rows = [
    [franck, monique, 25000, "Salaire — part épargne", 80, "CONFIRME"],
    [monique, franck, 15000, "Mobile Money", 72, "CONFIRME"],
    [franck, monique, 30000, "Prime", 50, "CONFIRME"],
    [monique, franck, 10000, "Dépôt cash", 40, "CONFIRME"],
    [franck, monique, 20000, "Économie du mois", 18, "CONFIRME"],
    [monique, franck, 12000, "Vente marché", 10, "CONFIRME"],
    [franck, null, 18000, "Mobile Money", 1, "EN_ATTENTE"],
  ];

  for (const [declarer, validator, amount, note, daysAgo, status] of rows) {
    const declaredAt = new Date(now - daysAgo * DAY);
    const entry = await prisma.savingsEntry.create({
      data: { coupleId: couple.id, declaredById: declarer.id, amount, note, status, declaredAt },
    });
    if (status === "CONFIRME" && validator) {
      await prisma.validation.create({
        data: {
          savingsEntryId: entry.id,
          validatedById: validator.id,
          decision: "CONFIRME",
          validatedAt: new Date(declaredAt.getTime() + 2 * 60 * 60 * 1000),
        },
      });
    }
  }

  console.log("✅ Seed terminé.");
  console.log("   Connexion démo : franck@example.com / monique@example.com — mot de passe : password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
