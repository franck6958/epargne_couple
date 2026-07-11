import Link from "next/link";
import { Wallet, Warning, CaretRight } from "@phosphor-icons/react/ssr";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { formatFcfa } from "@/lib/fcfa";
import { computeBreakdown, monthlySeries, statusClasses, statusLabel, type EntryWithUsers } from "@/lib/stats";
import SavingsChart from "@/app/components/SavingsChart";
import Avatar from "@/app/components/Avatar";

export default async function DashboardPage() {
  const user = await requireUser();
  const members = user.couple.users.map((u) => ({ id: u.id, name: u.name, image: u.image }));

  const entries = (await prisma.savingsEntry.findMany({
    where: { coupleId: user.coupleId },
    include: {
      declaredBy: { select: { id: true, name: true, image: true } },
      validation: { include: { validatedBy: { select: { name: true } } } },
    },
    orderBy: { declaredAt: "desc" },
  })) as EntryWithUsers[];

  const { total, perUser } = computeBreakdown(entries, members);
  const series = monthlySeries(entries);
  const pending = entries.filter((e) => e.status === "EN_ATTENTE");
  const pendingToValidate = pending.filter((e) => e.declaredById !== user.id);

  return (
    <div className="space-y-4">
      {/* Solde total */}
      <section className="animate-rise relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 p-5 text-white shadow-hero">
        {/* halo décoratif */}
        <div className="pointer-events-none absolute -right-10 -top-12 h-44 w-44 rounded-full bg-brand-400/20 blur-2xl" />
        <div className="relative">
          <div className="flex items-center gap-2 text-brand-100">
            <Wallet size={18} weight="duotone" />
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-brand-100/90">
              Solde total épargné
            </p>
          </div>
          <p className="mt-2 text-4xl font-bold tracking-tight tnum">{formatFcfa(total)}</p>

          <div className="rule-gold my-4 opacity-50" />

          <div className="grid grid-cols-2 gap-3">
            {perUser.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-2.5 rounded-xl bg-white/10 px-3 py-2.5 ring-1 ring-white/10 backdrop-blur"
              >
                <Avatar name={p.name} src={p.image} size={34} />
                <div className="min-w-0">
                  <p className="truncate text-[11px] text-brand-100/90">{p.name}</p>
                  <p className="text-base font-semibold tnum">{formatFcfa(p.amount)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Épargnes à valider */}
      {pendingToValidate.length > 0 && (
        <Link
          href="/valider"
          className="flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 to-amber-100/60 p-4 shadow-card transition hover:shadow-lift"
        >
          <Warning size={24} weight="duotone" className="shrink-0 text-amber-600" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-900">
              {pendingToValidate.length} épargne{pendingToValidate.length > 1 ? "s" : ""} à valider
            </p>
            <p className="text-xs text-amber-700">Votre partenaire attend votre confirmation.</p>
          </div>
          <CaretRight size={18} weight="bold" className="shrink-0 text-amber-600" />
        </Link>
      )}

      {/* Graphique d'évolution */}
      <section className="card overflow-hidden">
        <SavingsChart data={series} />
      </section>

      {/* Dernières épargnes */}
      <section className="card p-5">
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-700">Dernières épargnes</h2>
          <Link href="/historique" className="text-xs font-medium text-brand-700 hover:text-brand-800">
            Tout voir
          </Link>
        </div>
        {entries.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">Aucune épargne pour le moment.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {entries.slice(0, 5).map((e) => (
              <li key={e.id} className="flex items-center gap-3 py-2.5">
                <Avatar name={e.declaredBy.name} src={e.declaredBy.image} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-800 tnum">{formatFcfa(e.amount)}</p>
                  <p className="truncate text-xs text-slate-400">
                    {e.declaredBy.name}
                    {e.note ? ` · ${e.note}` : ""}
                  </p>
                </div>
                <span className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium ${statusClasses(e.status)}`}>
                  {statusLabel(e.status)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
