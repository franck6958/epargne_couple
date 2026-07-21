import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { prisma } from "./prisma";

/**
 * Couche d'accès aux données (Data Access Layer).
 * Toute logique protégée passe par ici : on ne fait jamais confiance au client.
 */
export const getCurrentUser = cache(async () => {
  const session = await auth();
  if (!session?.user?.id) return null;

  return prisma.user.findUnique({
    where: { id: session.user.id },
    include: { couple: { include: { users: true } } },
  });
});

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

/** L'autre membre du couple (ou null s'il n'a pas encore rejoint). */
export function partnerOf(user: CurrentUser) {
  return user.couple.users.find((u) => u.id !== user.id) ?? null;
}

/** Nombre de messages du partenaire non encore lus par l'utilisateur (badge de nav). */
export async function unreadMessageCount(user: CurrentUser): Promise<number> {
  const partner = partnerOf(user);
  if (!partner) return 0;
  return prisma.message.count({
    where: {
      coupleId: user.coupleId,
      senderId: partner.id,
      ...(user.messagesReadAt ? { createdAt: { gt: user.messagesReadAt } } : {}),
    },
  });
}
