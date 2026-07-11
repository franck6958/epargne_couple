import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/dal";
import { formatFcfa } from "@/lib/fcfa";
import ValidateCard from "./ValidateCard";

const dateFmt = (d: Date) =>
  d.toLocaleString("fr-FR", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function ValiderPage() {
  const user = await requireUser();

  const pending = await prisma.savingsEntry.findMany({
    where: { coupleId: user.coupleId, status: "EN_ATTENTE" },
    include: { declaredBy: { select: { id: true, name: true, image: true } } },
    orderBy: { declaredAt: "asc" },
  });

  const toValidate = pending.filter((e) => e.declaredById !== user.id);
  const mine = pending.filter((e) => e.declaredById === user.id);

  return (
    <div className="space-y-5">
      <h1 className="text-lg font-bold text-slate-800">Valider une épargne</h1>

      <section>
        <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
          À valider ({toValidate.length})
        </h2>
        {toValidate.length === 0 ? (
          <p className="rounded-2xl bg-white p-5 text-center text-sm text-slate-400 shadow-sm">
            Rien à valider pour le moment. 👍
          </p>
        ) : (
          <div className="space-y-3">
            {toValidate.map((e) => (
              <ValidateCard
                key={e.id}
                id={e.id}
                amount={e.amount}
                note={e.note}
                declaredByName={e.declaredBy.name}
                declaredByImage={e.declaredBy.image}
                declaredAt={dateFmt(e.declaredAt)}
              />
            ))}
          </div>
        )}
      </section>

      {mine.length > 0 && (
        <section>
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            En attente de validation par votre partenaire
          </h2>
          <div className="space-y-3">
            {mine.map((e) => (
              <div key={e.id} className="rounded-2xl bg-white p-4 opacity-80 shadow-sm">
                <p className="text-lg font-bold text-slate-800">{formatFcfa(e.amount)}</p>
                <p className="text-xs text-slate-400">
                  Vous · {dateFmt(e.declaredAt)}
                  {e.note ? ` · ${e.note}` : ""}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
