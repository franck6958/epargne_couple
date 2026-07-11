"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

// Data URL max ~450 Ko (une photo carrée 256px JPEG pèse ~20-60 Ko ; marge large).
const MAX_LEN = 450_000;

export type ProfileState = { error?: string; success?: boolean };

/** Enregistre la photo de profil (data URL image) de l'utilisateur connecté. */
export async function updateProfilePhoto(dataUrl: string): Promise<ProfileState> {
  const user = await requireUser();

  if (typeof dataUrl !== "string" || !dataUrl.startsWith("data:image/")) {
    return { error: "Image invalide." };
  }
  if (dataUrl.length > MAX_LEN) {
    return { error: "Image trop lourde. Choisissez une photo plus légère." };
  }

  await prisma.user.update({ where: { id: user.id }, data: { image: dataUrl } });
  revalidatePath("/", "layout");
  return { success: true };
}

/** Retire la photo de profil (retour aux initiales). */
export async function removeProfilePhoto(): Promise<ProfileState> {
  const user = await requireUser();
  await prisma.user.update({ where: { id: user.id }, data: { image: null } });
  revalidatePath("/", "layout");
  return { success: true };
}
