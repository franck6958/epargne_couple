import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Compteur de messages non lus pour l'onglet Messages (sondé par la barre de nav).
export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth();
  const uid = session?.user?.id;
  const coupleId = session?.user?.coupleId;
  if (!uid || !coupleId) return NextResponse.json({ count: 0 });

  const me = await prisma.user.findUnique({
    where: { id: uid },
    select: { messagesReadAt: true },
  });

  // Non lus = messages du partenaire (pas les miens) postérieurs à ma dernière lecture.
  const count = await prisma.message.count({
    where: {
      coupleId,
      senderId: { not: uid },
      ...(me?.messagesReadAt ? { createdAt: { gt: me.messagesReadAt } } : {}),
    },
  });

  return NextResponse.json({ count });
}
