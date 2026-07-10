"use server";

import { randomBytes } from "node:crypto";
import { AuthError } from "next-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { signIn, signOut } from "@/lib/auth";

export type AuthState = { error?: string } | undefined;

function generateInviteCode(): string {
  // 6 caractères lisibles (sans 0/O/1/I).
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(6);
  let code = "";
  for (let i = 0; i < 6; i++) code += alphabet[bytes[i] % alphabet.length];
  return code;
}

const registerSchema = z.object({
  name: z.string().trim().min(2, "Le nom doit contenir au moins 2 caractères."),
  email: z.string().trim().toLowerCase().email("Email invalide."),
  password: z.string().min(6, "Le mot de passe doit contenir au moins 6 caractères."),
  inviteCode: z.string().trim().optional(),
});

export async function register(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    inviteCode: formData.get("inviteCode") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };
  }

  const { name, email, password, inviteCode } = parsed.data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "Un compte existe déjà avec cet email." };

  let coupleId: string;

  if (inviteCode && inviteCode.length > 0) {
    const couple = await prisma.couple.findUnique({
      where: { inviteCode: inviteCode.toUpperCase() },
      include: { users: true },
    });
    if (!couple) return { error: "Code d'invitation invalide." };
    if (couple.users.length >= 2) {
      return { error: "Ce couple a déjà deux membres." };
    }
    coupleId = couple.id;
  } else {
    // Génère un code unique (quasi certain du premier coup, on réessaie par sécurité).
    let code = generateInviteCode();
    for (let i = 0; i < 5; i++) {
      const clash = await prisma.couple.findUnique({ where: { inviteCode: code } });
      if (!clash) break;
      code = generateInviteCode();
    }
    const couple = await prisma.couple.create({ data: { inviteCode: code } });
    coupleId = couple.id;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({ data: { name, email, passwordHash, coupleId } });

  // Connexion automatique puis redirection (signIn lève la redirection).
  await signIn("credentials", { email, password, redirectTo: "/dashboard" });
  return undefined;
}

export async function authenticate(_prev: AuthState, formData: FormData): Promise<AuthState> {
  try {
    await signIn("credentials", {
      email: String(formData.get("email") ?? "").toLowerCase().trim(),
      password: String(formData.get("password") ?? ""),
      redirectTo: "/dashboard",
    });
    return undefined;
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Email ou mot de passe incorrect." };
    }
    throw error; // redirection NextAuth : à laisser remonter
  }
}

export async function logout(): Promise<void> {
  await signOut({ redirectTo: "/login" });
}
