"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser, partnerOf } from "@/lib/dal";
import { notify } from "@/lib/notifications";
import { formatFcfa } from "@/lib/fcfa";

export type ActionState = { error?: string; success?: string } | undefined;

function revalidateAll() {
  revalidatePath("/dashboard");
  revalidatePath("/valider");
  revalidatePath("/historique");
}

const declareSchema = z.object({
  amount: z.coerce
    .number({ error: "Montant invalide." })
    .int("Le montant doit être un entier (FCFA).")
    .positive("Le montant doit être supérieur à 0."),
  note: z.string().trim().max(200).optional(),
});

export async function declareSaving(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();

  const parsed = declareSchema.safeParse({
    amount: formData.get("amount"),
    note: formData.get("note") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Formulaire invalide." };

  const { amount, note } = parsed.data;

  const entry = await prisma.savingsEntry.create({
    data: { coupleId: user.coupleId, declaredById: user.id, amount, note: note || null },
  });

  const partner = partnerOf(user);
  if (partner) {
    await notify({
      userId: partner.id,
      email: partner.email,
      savingsEntryId: entry.id,
      type: "DEMANDE",
      title: "Épargne à valider",
      content: `${user.name} a déclaré ${formatFcfa(amount)}. Confirmez la réception pour l'ajouter au solde.`,
    });
  }

  revalidateAll();
  return { success: `Épargne de ${formatFcfa(amount)} déclarée. En attente de validation par votre partenaire.` };
}

const validateSchema = z.object({
  entryId: z.string().min(1),
  decision: z.enum(["CONFIRME", "REJETE"]),
  comment: z.string().trim().max(200).optional(),
});

export async function validateSaving(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const user = await requireUser();

  const parsed = validateSchema.safeParse({
    entryId: formData.get("entryId"),
    decision: formData.get("decision"),
    comment: formData.get("comment") || undefined,
  });
  if (!parsed.success) return { error: "Requête invalide." };

  const { entryId, decision, comment } = parsed.data;

  const entry = await prisma.savingsEntry.findUnique({
    where: { id: entryId },
    include: { declaredBy: true },
  });

  // Sécurité : appartenance au couple + validation CROISÉE obligatoire.
  if (!entry || entry.coupleId !== user.coupleId) return { error: "Épargne introuvable." };
  if (entry.status !== "EN_ATTENTE") return { error: "Cette épargne a déjà été traitée." };
  if (entry.declaredById === user.id) {
    return { error: "Vous ne pouvez pas valider votre propre épargne — c'est à votre partenaire de le faire." };
  }

  await prisma.$transaction([
    prisma.validation.create({
      data: { savingsEntryId: entry.id, validatedById: user.id, decision, comment: comment || null },
    }),
    prisma.savingsEntry.update({ where: { id: entry.id }, data: { status: decision } }),
  ]);

  await notify({
    userId: entry.declaredById,
    email: entry.declaredBy.email,
    savingsEntryId: entry.id,
    type: decision === "CONFIRME" ? "VALIDATION" : "REJET",
    title: decision === "CONFIRME" ? "Épargne confirmée ✅" : "Épargne signalée ⚠️",
    content:
      decision === "CONFIRME"
        ? `${user.name} a confirmé votre épargne de ${formatFcfa(entry.amount)}. Elle est ajoutée au solde commun.`
        : `${user.name} a signalé un problème sur votre épargne de ${formatFcfa(entry.amount)}.${
            comment ? ` Motif : ${comment}` : ""
          }`,
  });

  revalidateAll();
  return { success: decision === "CONFIRME" ? "Épargne confirmée et ajoutée au solde." : "Problème signalé à votre partenaire." };
}

export async function markNotificationsRead(): Promise<void> {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, read: false },
    data: { read: true },
  });
  revalidatePath("/dashboard");
}
