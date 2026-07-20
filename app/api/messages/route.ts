import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// Route de polling : appelée régulièrement par le fil de discussion pour récupérer
// les nouveaux messages. Jamais mise en cache (dépend de la session + de la base).
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const session = await auth();
  const coupleId = session?.user?.coupleId;
  if (!coupleId) {
    return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
  }

  // Curseur incrémental : on ne renvoie que les messages plus récents que `after`.
  const afterRaw = req.nextUrl.searchParams.get("after");
  const after = afterRaw ? new Date(afterRaw) : null;
  const hasCursor = after !== null && !Number.isNaN(after.getTime());

  const messages = await prisma.message.findMany({
    where: {
      coupleId,
      ...(hasCursor ? { createdAt: { gt: after } } : {}),
    },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: { id: true, content: true, senderId: true, createdAt: true },
  });

  return NextResponse.json({
    messages: messages.map((m) => ({
      id: m.id,
      content: m.content,
      senderId: m.senderId,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}
