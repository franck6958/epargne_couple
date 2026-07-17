"use client";

import Link from "next/link";
import { useActionState } from "react";
import { register, type AuthState } from "@/app/actions/auth";
import PasswordField from "@/app/components/PasswordField";
import Spinner from "@/app/components/Spinner";

export default function RegisterForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(register, undefined);

  return (
    <form action={action} className="card p-6 shadow-lift">
      <h2 className="mb-4 text-lg font-semibold text-slate-800">Créer un compte</h2>

      {state?.error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}

      <label className="mb-1 block text-sm font-medium text-slate-600" htmlFor="name">
        Votre nom
      </label>
      <input id="name" name="name" required autoComplete="name" className="field mb-4" />

      <label className="mb-1 block text-sm font-medium text-slate-600" htmlFor="email">
        Email
      </label>
      <input id="email" name="email" type="email" required autoComplete="email" className="field mb-4" />

      <label className="mb-1 block text-sm font-medium text-slate-600" htmlFor="password">
        Mot de passe
      </label>
      <PasswordField
        id="password"
        name="password"
        required
        minLength={6}
        autoComplete="new-password"
        wrapperClassName="mb-4"
      />

      <label className="mb-1 block text-sm font-medium text-slate-600" htmlFor="inviteCode">
        Code d&apos;invitation <span className="font-normal text-slate-400">(optionnel)</span>
      </label>
      <input
        id="inviteCode"
        name="inviteCode"
        placeholder="Pour rejoindre votre partenaire"
        autoCapitalize="characters"
        className="field mb-1 uppercase"
      />
      <p className="mb-5 text-xs text-slate-400">
        Laissez vide pour créer un nouveau couple. Vous obtiendrez un code à partager.
      </p>

      <button
        type="submit"
        disabled={pending}
        className="btn-primary flex items-center justify-center gap-2"
      >
        {pending && <Spinner size={16} />}
        {pending ? "Création…" : "Créer mon compte"}
      </button>

      <p className="mt-4 text-center text-sm text-slate-500">
        Déjà un compte ?{" "}
        <Link href="/login" className="font-semibold text-brand-700">
          Se connecter
        </Link>
      </p>
    </form>
  );
}
