"use client";

import { useActionState, useState } from "react";
import { SealCheck, Warning } from "@phosphor-icons/react";
import { validateSaving, type ActionState } from "@/app/actions/savings";
import { formatFcfa } from "@/lib/fcfa";
import Avatar from "@/app/components/Avatar";
import Spinner from "@/app/components/Spinner";

type Props = {
  id: string;
  amount: number;
  note: string | null;
  declaredByName: string;
  declaredByImage: string | null;
  declaredAt: string;
};

export default function ValidateCard({ id, amount, note, declaredByName, declaredByImage, declaredAt }: Props) {
  const [mode, setMode] = useState<"idle" | "rejecting">("idle");
  const [state, action, pending] = useActionState<ActionState, FormData>(validateSaving, undefined);

  return (
    <form action={action} className="card p-4">
      <input type="hidden" name="entryId" value={id} />

      <div className="flex items-start gap-3">
        <Avatar name={declaredByName} src={declaredByImage} size={40} />
        <div className="min-w-0">
          <p className="text-xl font-bold text-slate-800 tnum">{formatFcfa(amount)}</p>
          <p className="text-xs text-slate-400">
            {declaredByName} · {declaredAt}
          </p>
          {note && <p className="mt-1 text-sm text-slate-600">« {note} »</p>}
        </div>
      </div>

      {state?.error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{state.error}</p>}

      {mode === "rejecting" && (
        <textarea
          name="comment"
          rows={2}
          maxLength={200}
          placeholder="Précisez le problème (montant incorrect, non reçu…)"
          className="field mt-3 text-sm"
        />
      )}

      <div className="mt-3 flex gap-2">
        {mode === "idle" ? (
          <>
            <button
              type="submit"
              name="decision"
              value="CONFIRME"
              disabled={pending}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-b from-brand-600 to-brand-800 py-2.5 text-sm font-semibold text-white shadow-[0_6px_16px_-6px_rgba(15,118,110,0.6)] transition active:translate-y-px disabled:opacity-60"
            >
              {pending ? <Spinner size={16} /> : <SealCheck size={18} weight="fill" />}
              {pending ? "Confirmation…" : "Confirmer l'épargne"}
            </button>
            <button
              type="button"
              onClick={() => setMode("rejecting")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              <Warning size={17} weight="duotone" />
              Signaler
            </button>
          </>
        ) : (
          <>
            <button
              type="submit"
              name="decision"
              value="REJETE"
              disabled={pending}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
            >
              {pending ? <Spinner size={16} /> : <Warning size={18} weight="fill" />}
              {pending ? "Envoi…" : "Confirmer le signalement"}
            </button>
            <button
              type="button"
              onClick={() => setMode("idle")}
              className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
          </>
        )}
      </div>
    </form>
  );
}
