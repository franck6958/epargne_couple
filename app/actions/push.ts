"use server";

import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";

const subSchema = z.object({
  endpoint: z.string().url(),
  p256dh: z.string().min(1),
  auth: z.string().min(1),
});

export async function saveSubscription(sub: unknown): Promise<{ ok: boolean }> {
  const user = await requireUser();
  const parsed = subSchema.safeParse(sub);
  if (!parsed.success) return { ok: false };

  const { endpoint, p256dh, auth } = parsed.data;
  await prisma.pushSubscription.upsert({
    where: { endpoint },
    update: { userId: user.id, p256dh, auth },
    create: { endpoint, p256dh, auth, userId: user.id },
  });
  return { ok: true };
}

const deviceTokenSchema = z.object({
  token: z.string().min(1),
  platform: z.enum(["android", "ios"]),
});

export async function saveDeviceToken(input: unknown): Promise<{ ok: boolean }> {
  const user = await requireUser();
  const parsed = deviceTokenSchema.safeParse(input);
  if (!parsed.success) return { ok: false };

  const { token, platform } = parsed.data;
  await prisma.deviceToken.upsert({
    where: { token },
    update: { userId: user.id, platform },
    create: { token, platform, userId: user.id },
  });
  return { ok: true };
}
