import { Users, ShareNetwork } from "@phosphor-icons/react/ssr";
import { requireUser, partnerOf } from "@/lib/dal";
import CopyCode from "./CopyCode";
import Avatar from "@/app/components/Avatar";

export default async function CouplePage() {
  const user = await requireUser();
  const partner = partnerOf(user);

  return (
    <div>
      <h1 className="mb-4 text-lg font-bold text-slate-800">Notre couple</h1>

      <section className="card p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Users size={18} weight="duotone" className="text-brand-600" />
          Membres
        </h2>
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          <li className="flex items-center gap-2.5">
            <Avatar name={user.name} size={30} />
            {user.name} <span className="text-slate-400">(vous)</span>
          </li>
          {partner ? (
            <li className="flex items-center gap-2.5">
              <Avatar name={partner.name} size={30} />
              {partner.name}
            </li>
          ) : (
            <li className="text-slate-400">En attente du second membre…</li>
          )}
        </ul>
      </section>

      {!partner && (
        <section className="mt-4 rounded-2xl border border-brand-100 bg-gradient-to-br from-brand-50 to-white p-5 text-center shadow-card">
          <ShareNetwork size={30} weight="duotone" className="mx-auto mb-2 text-brand-600" />
          <p className="text-sm text-slate-600">Code d'invitation à partager avec votre partenaire :</p>
          <p className="mt-3 select-all font-mono text-3xl font-bold tracking-[0.3em] text-brand-800 tnum">
            {user.couple.inviteCode}
          </p>
          <CopyCode code={user.couple.inviteCode} />
          <p className="mt-3 text-xs text-slate-400">
            Votre partenaire saisit ce code lors de la création de son compte pour vous rejoindre.
          </p>
        </section>
      )}
    </div>
  );
}
