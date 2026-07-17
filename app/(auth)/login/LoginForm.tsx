"use client";

import Link from "next/link";
import { useActionState } from "react";
import { authenticate, type AuthState } from "@/app/actions/auth";
import PasswordField from "@/app/components/PasswordField";
import Spinner from "@/app/components/Spinner";

export default function LoginForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(authenticate, undefined);

  return (
    <form action={action} className="card p-6 shadow-lift">
      <h2 className="mb-4 text-lg font-semibold text-slate-800">Connexion</h2>

      {state?.error && (
        <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}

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
        autoComplete="current-password"
        wrapperClassName="mb-5"
      />

      <button
        type="submit"
        disabled={pending}
        className="btn-primary flex items-center justify-center gap-2"
      >
        {pending && <Spinner size={16} />}
        {pending ? "Connexion…" : "Se connecter"}
      </button>

      <p className="mt-4 text-center text-sm text-slate-500">
        Pas encore de compte ?{" "}
        <Link href="/register" className="font-semibold text-brand-700">
          Créer un compte
        </Link>
      </p>
    </form>
  );
}
