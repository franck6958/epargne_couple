"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser, partnerOf } from "@/lib/dal";
import { sendPushToUser } from "@/lib/push";

/** Forme d'un message envoyée au client (dates sérialisées en ISO). */
export type ChatMessage = {
  id: string;
  content: string;
  senderId: string;
  createdAt: string;
};

export type SendResult =
  | { ok: true; message: ChatMessage }
  | { ok: false; error: string };

const schema = z
  .string()
  .trim()
  .min(1, "Message vide.")
  .max(2000, "Message trop long (2000 caractères max).");

export async function sendMessage(raw: string): Promise<SendResult> {
  const user = await requireUser();

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Message invalide." };
  }
  const content = parsed.data;

  const msg = await prisma.message.create({
    data: { coupleId: user.coupleId, senderId: user.id, content },
    select: { id: true, content: true, senderId: true, createdAt: true },
  });

  // Notification push légère au partenaire (pas de ligne Notification pour ne pas
  // polluer le journal). Non bloquant : un échec d'envoi ne doit pas casser le message.
  const partner = partnerOf(user);
  if (partner) {
    await sendPushToUser(partner.id, {
      title: `💬 ${user.name}`,
      body: content.length > 120 ? `${content.slice(0, 117)}…` : content,
      url: "/messages",
    }).catch(() => {});
  }

  return {
    ok: true,
    message: {
      id: msg.id,
      content: msg.content,
      senderId: msg.senderId,
      createdAt: msg.createdAt.toISOString(),
    },
  };
}

/** Marque la messagerie comme lue pour l'utilisateur courant (remet le badge à zéro). */
export async function markMessagesRead(): Promise<void> {
  const user = await requireUser();
  await prisma.user.update({
    where: { id: user.id },
    data: { messagesReadAt: new Date() },
  });
}
