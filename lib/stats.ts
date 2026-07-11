import type { SavingsEntry, SavingsStatus } from "@prisma/client";

export type EntryWithUsers = SavingsEntry & {
  declaredBy: { id: string; name: string; image: string | null };
  validation: { validatedAt: Date; validatedBy: { name: string } } | null;
};

type Member = { id: string; name: string; image?: string | null };

/** Solde et répartition par personne, calculés sur les épargnes CONFIRMÉES uniquement. */
export function computeBreakdown(entries: EntryWithUsers[], members: Member[]) {
  const confirmed = entries.filter((e) => e.status === "CONFIRME");
  const perUser = new Map<string, number>();
  for (const m of members) perUser.set(m.id, 0);
  for (const e of confirmed) {
    perUser.set(e.declaredById, (perUser.get(e.declaredById) ?? 0) + e.amount);
  }
  const total = confirmed.reduce((acc, e) => acc + e.amount, 0);
  return {
    total,
    perUser: members.map((m) => ({
      id: m.id,
      name: m.name,
      image: m.image ?? null,
      amount: perUser.get(m.id) ?? 0,
    })),
  };
}

/** Cumul de l'épargne confirmée par mois (pour le graphique d'évolution). */
export function monthlySeries(entries: EntryWithUsers[]) {
  const confirmed = entries
    .filter((e) => e.status === "CONFIRME")
    .sort((a, b) => a.declaredAt.getTime() - b.declaredAt.getTime());

  const byMonth = new Map<string, number>();
  for (const e of confirmed) {
    const d = e.declaredAt;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    byMonth.set(key, (byMonth.get(key) ?? 0) + e.amount);
  }

  let cumulative = 0;
  return [...byMonth.entries()].map(([month, amount]) => {
    cumulative += amount;
    const [y, m] = month.split("-");
    const label = new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("fr-FR", {
      month: "short",
      year: "2-digit",
    });
    return { month, label, amount, cumulative };
  });
}

export function statusLabel(status: SavingsStatus): string {
  switch (status) {
    case "CONFIRME":
      return "Confirmé";
    case "REJETE":
      return "Rejeté";
    default:
      return "En attente";
  }
}

export function statusClasses(status: SavingsStatus): string {
  switch (status) {
    case "CONFIRME":
      return "bg-emerald-100 text-emerald-700";
    case "REJETE":
      return "bg-red-100 text-red-700";
    default:
      return "bg-amber-100 text-amber-700";
  }
}
