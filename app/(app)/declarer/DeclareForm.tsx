"use client";

import { useRef } from "react";
import { useActionState } from "react";
import { PiggyBank } from "@phosphor-icons/react";
import { declareSaving, type ActionState } from "@/app/actions/savings";
import Spinner from "@/app/components/Spinner";

const quick = [1000, 2000, 5000, 10000, 25000];

export default function DeclareForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);

  const [state, action, pending] = useActionState<ActionState, FormData>(async (prev, fd) => {
    const res = await declareSaving(prev, fd);
    if (res?.success) formRef.current?.reset();
    return res;
  }, undefined);

  return (
    <form ref={formRef} action={action} className="space-y-4">
      {state?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      {state?.success && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.success}</p>
      )}

      <div className="card p-5">
        <label htmlFor="amount" className="mb-1 block text-sm font-medium text-slate-600">
          Montant (FCFA)
        </label>
        <input
          ref={amountRef}
          id="amount"
          name="amount"
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          required
          placeholder="0"
          className="field text-2xl font-semibold tnum"
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {quick.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => {
                if (amountRef.current) amountRef.current.value = String(v);
              }}
              className="rounded-full border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:border-brand-400 hover:text-brand-700"
            >
              +{v.toLocaleString("fr-FR")}
            </button>
          ))}
        </div>

        <label htmlFor="note" className="mb-1 mt-5 block text-sm font-medium text-slate-600">
          Note <span className="font-normal text-slate-400">(optionnel)</span>
        </label>
        <input
          id="note"
          name="note"
          maxLength={200}
          placeholder="Ex : Mobile Money, Dépôt cash…"
          className="field"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="btn-primary flex items-center justify-center gap-2"
      >
        {pending ? <Spinner size={20} /> : <PiggyBank size={22} weight="fill" />}
        {pending ? "Enregistrement…" : "J'ai épargné"}
      </button>

      <p className="text-center text-xs text-slate-400">
        Votre partenaire recevra une demande de validation avant que le montant ne soit ajouté au solde.
      </p>
    </form>
  );
}
