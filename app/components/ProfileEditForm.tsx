"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { updateProfile, type ProfileState } from "@/app/actions/profile";
import Spinner from "@/app/components/Spinner";

export default function ProfileEditForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState<ProfileState, FormData>(updateProfile, {});
  const router = useRouter();

  useEffect(() => {
    if (state.success) router.refresh();
  }, [state.success, router]);

  return (
    <form action={action} className="space-y-3">
      {state.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      )}
      {state.success && (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Profil mis à jour.</p>
      )}

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-600" htmlFor="profile-name">
          Nom
        </label>
        <input
          id="profile-name"
          name="name"
          required
          defaultValue={name}
          autoComplete="name"
          className="field"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-slate-600" htmlFor="profile-email">
          Email
        </label>
        <input
          id="profile-email"
          name="email"
          type="email"
          required
          defaultValue={email}
          autoComplete="email"
          className="field"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="flex items-center justify-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700 disabled:opacity-60"
      >
        {pending && <Spinner size={16} />}
        {pending ? "Enregistrement…" : "Enregistrer"}
      </button>
    </form>
  );
}
