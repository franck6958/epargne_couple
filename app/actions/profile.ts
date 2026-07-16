"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { requireUser } from "@/lib/dal";
import { prisma } from "@/lib/prisma";

// Data URL max ~450 Ko (une photo carrée 256px JPEG pèse ~20-60 Ko ; marge large).
const MAX_LEN = 450_000;

export type ProfileState = { error?: string; success?: boolean };

const profileSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères."),
  email: z.string().trim().toLowerCase().email("Email invalide."),
});

/** Met à jour le nom et l'email de l'utilisateur connecté. */
export async function updateProfile(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };
  }
  const { name, email } = parsed.data;

  if (email !== user.email) {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) return { error: "Un compte existe déjà avec cet email." };
  }

  await prisma.user.update({ where: { id: user.id }, data: { name, email } });
  revalidatePath("/", "layout");
  return { success: true };
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "Mot de passe actuel requis."),
    newPassword: z.string().min(6, "Le nouveau mot de passe doit contenir au moins 6 caractères."),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Les mots de passe ne correspondent pas.",
    path: ["confirmPassword"],
  });

/** Change le mot de passe de l'utilisateur connecté (vérifie l'ancien). */
export async function changePassword(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const parsed = passwordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };
  }

  const valid = await bcrypt.compare(parsed.data.currentPassword, user.passwordHash);
  if (!valid) return { error: "Mot de passe actuel incorrect." };

  const passwordHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash } });
  return { success: true };
}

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
