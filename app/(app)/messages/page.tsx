import { prisma } from "@/lib/prisma";
import { requireUser, partnerOf } from "@/lib/dal";
import type { ChatMessage } from "@/app/actions/messages";
import Chat from "./Chat";

export default async function MessagesPage() {
  const user = await requireUser();
  const partner = partnerOf(user);

  // Les 50 derniers messages (les plus récents), remis en ordre chronologique.
  const recent = await prisma.message.findMany({
    where: { coupleId: user.coupleId },
    orderBy: { createdAt: "desc" },
    take: 50,
    select: { id: true, content: true, senderId: true, createdAt: true },
  });
  recent.reverse();

  const initialMessages: ChatMessage[] = recent.map((m) => ({
    id: m.id,
    content: m.content,
    senderId: m.senderId,
    createdAt: m.createdAt.toISOString(),
  }));

  return (
    <Chat
      meId={user.id}
      partner={partner ? { name: partner.name, image: partner.image } : null}
      initialMessages={initialMessages}
    />
  );
}
