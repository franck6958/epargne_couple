"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePassword, type ProfileState } from "@/app/actions/profile";
import PasswordField from "@/app/components/PasswordField";

export default function ChangePasswordForm() {
  const [state, action, pending] = useActionState<ProfileState, FormData>(changePassword, {});
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      {state.success && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Mot de passe modifié.
        </p>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-600" htmlFor="currentPassword">
          Mot de passe actuel
        </label>
        <PasswordField id="currentPassword" name="currentPassword" required autoComplete="current-password" />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-600" htmlFor="newPassword">
          Nouveau mot de passe
        </label>
        <PasswordField
          id="newPassword"
          name="newPassword"
          required
          minLength={6}
          autoComplete="new-password"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-600" htmlFor="confirmPassword">
          Confirmer le nouveau mot de passe
        </label>
        <PasswordField
          id="confirmPassword"
          name="confirmPassword"
          required
          minLength={6}
          autoComplete="new-password"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
      >
        {pending ? "Enregistrement…" : "Changer le mot de passe"}
      </button>
    </form>
  );
}
