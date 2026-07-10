import { PlusCircle, SealCheck, Warning } from "@phosphor-icons/react/ssr";
import type { Icon } from "@phosphor-icons/react";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { formatFcfa } from "@/lib/fcfa";

type JournalEvent = {
  at: Date;
  kind: "declaration" | "confirmation" | "rejet";
  actor: string;
  amount: number;
  note: string | null;
  comment?: string | null;
};

const dateFmt = (d: Date) =>
  d.toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

export default async function HistoriquePage() {
  const user = await requireUser();

  const entries = await prisma.savingsEntry.findMany({
    where: { coupleId: user.coupleId },
    include: {
      declaredBy: { select: { name: true } },
      validation: { include: { validatedBy: { select: { name: true } } } },
    },
    orderBy: { declaredAt: "desc" },
  });

  const events: JournalEvent[] = [];
  for (const e of entries) {
    events.push({
      at: e.declaredAt,
      kind: "declaration",
      actor: e.declaredBy.name,
      amount: e.amount,
      note: e.note,
    });
    if (e.validation) {
      events.push({
        at: e.validation.validatedAt,
        kind: e.validation.decision === "CONFIRME" ? "confirmation" : "rejet",
        actor: e.validation.validatedBy.name,
        amount: e.amount,
        note: e.note,
        comment: e.validation.comment,
      });
    }
  }
  events.sort((a, b) => b.at.getTime() - a.at.getTime());

  const meta: Record<
    JournalEvent["kind"],
    { Icon: Icon; iconColor: string; label: string; color: string }
  > = {
    declaration: { Icon: PlusCircle, iconColor: "text-brand-600", label: "Déclaration", color: "text-slate-700" },
    confirmation: { Icon: SealCheck, iconColor: "text-emerald-600", label: "Confirmation", color: "text-emerald-700" },
    rejet: { Icon: Warning, iconColor: "text-red-500", label: "Signalement", color: "text-red-700" },
  };

  return (
    <div>
      <h1 className="mb-1 text-lg font-bold text-slate-800">Historique</h1>
      <p className="mb-4 text-xs text-slate-400">
        Journal horodaté et non modifiable de toutes les actions du couple.
      </p>

      {events.length === 0 ? (
        <p className="card p-5 text-center text-sm text-slate-400">
          Aucune action enregistrée.
        </p>
      ) : (
        <ol className="space-y-2">
          {events.map((ev, i) => {
            const m = meta[ev.kind];
            return (
              <li key={i} className="card flex gap-3 p-3.5">
                <m.Icon size={24} weight="duotone" className={`mt-0.5 shrink-0 ${m.iconColor}`} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className={`text-sm font-semibold ${m.color}`}>{m.label}</p>
                    <p className="text-sm font-bold text-slate-800 tnum">{formatFcfa(ev.amount)}</p>
                  </div>
                  <p className="text-xs text-slate-500">
                    {ev.kind === "declaration" ? `Déclarée par ${ev.actor}` : `Par ${ev.actor}`}
                    {ev.note ? ` · ${ev.note}` : ""}
                  </p>
                  {ev.comment && <p className="mt-0.5 text-xs italic text-red-600">Motif : {ev.comment}</p>}
                  <p className="mt-0.5 text-[11px] text-slate-400">{dateFmt(ev.at)}</p>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
