import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { notify } from "@/lib/notifications";
import { formatFcfa } from "@/lib/fcfa";

// Cameroun = WAT (UTC+1), sans changement d'heure.
const WAT_OFFSET_MIN = 60;

function startOfWatDay(now: Date): Date {
  const wat = new Date(now.getTime() + WAT_OFFSET_MIN * 60000);
  const utcMidnightWat = Date.UTC(wat.getUTCFullYear(), wat.getUTCMonth(), wat.getUTCDate(), 0, 0, 0);
  return new Date(utcMidnightWat - WAT_OFFSET_MIN * 60000);
}

function authorized(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const header = req.headers.get("authorization");
  if (header === `Bearer ${secret}`) return true;
  return req.nextUrl.searchParams.get("secret") === secret;
}

async function run() {
  const now = new Date();
  const dayStart = startOfWatDay(now);
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  let reminders = 0;
  let relances = 0;

  const couples = await prisma.couple.findMany({ include: { users: true } });

  for (const couple of couples) {
    // ── Rappel quotidien : aucune épargne déclarée aujourd'hui (avant 18h WAT) ──
    const todayCount = await prisma.savingsEntry.count({
      where: { coupleId: couple.id, declaredAt: { gte: dayStart } },
    });

    if (todayCount === 0) {
      for (const u of couple.users) {
        // Anti-doublon : un seul rappel par jour et par personne.
        const already = await prisma.notification.count({
          where: { userId: u.id, type: "RAPPEL", createdAt: { gte: dayStart } },
        });
        if (already === 0) {
          await notify({
            userId: u.id,
            email: u.email,
            type: "RAPPEL",
            title: "Rappel d'épargne ⏰",
            content: "Aucune épargne n'a encore été déclarée aujourd'hui. Pensez-y avant 18h !",
          });
          reminders++;
        }
      }
    }

    // ── Relance : épargne en attente depuis plus de 24h ──
    const stale = await prisma.savingsEntry.findMany({
      where: { coupleId: couple.id, status: "EN_ATTENTE", declaredAt: { lt: dayAgo } },
      include: { declaredBy: true },
    });

    for (const entry of stale) {
      // Le partenaire (celui qui doit valider) est relancé, une seule fois.
      const validator = couple.users.find((u) => u.id !== entry.declaredById);
      if (!validator) continue;

      const already = await prisma.notification.count({
        where: { userId: validator.id, type: "RELANCE", savingsEntryId: entry.id },
      });
      if (already === 0) {
        await notify({
          userId: validator.id,
          email: validator.email,
          savingsEntryId: entry.id,
          type: "RELANCE",
          title: "Épargne en attente ⚠️",
          content: `L'épargne de ${formatFcfa(entry.amount)} déclarée par ${entry.declaredBy.name} attend votre validation depuis plus de 24h.`,
        });
        relances++;
      }
    }
  }

  return { ok: true, reminders, relances };
}

export async function GET(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  return NextResponse.json(await run());
}

export async function POST(req: NextRequest) {
  if (!authorized(req)) return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  return NextResponse.json(await run());
}
