import "server-only";
import type { NotificationType } from "@prisma/client";
import { prisma } from "./prisma";
import { sendPushToUser } from "./push";
import { sendEmail } from "./email";

/**
 * Crée une notification en base, l'envoie en push (PWA) et, si un email est fourni,
 * par email. Les canaux indisponibles (VAPID/Resend non configurés) sont ignorés.
 */
export async function notify(opts: {
  userId: string;
  type: NotificationType;
  title: string;
  content: string;
  savingsEntryId?: string;
  email?: string | null;
}): Promise<void> {
  await prisma.notification.create({
    data: {
      userId: opts.userId,
      type: opts.type,
      title: opts.title,
      content: opts.content,
      savingsEntryId: opts.savingsEntryId,
    },
  });

  await sendPushToUser(opts.userId, { title: opts.title, body: opts.content });

  if (opts.email) {
    await sendEmail({ to: opts.email, subject: opts.title, text: opts.content });
  }
}
