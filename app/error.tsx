"use client";

import { useSyncExternalStore } from "react";
import { WifiSlash, ArrowClockwise } from "@phosphor-icons/react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

const getSnapshot = () => !navigator.onLine;
const getServerSnapshot = () => false;

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const offline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
      <WifiSlash size={48} weight="duotone" className="text-slate-400" />
      <h1 className="text-lg font-bold text-slate-800">
        {offline ? "Vous êtes hors connexion" : "Une erreur est survenue"}
      </h1>
      <p className="text-sm text-slate-500">
        {offline
          ? "Cette action nécessite une connexion internet. Réessayez une fois reconnecté."
          : "Réessayez dans un instant."}
      </p>
      <button
        type="button"
        onClick={reset}
        className="inline-flex items-center gap-2 rounded-full bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-700"
      >
        <ArrowClockwise size={16} weight="bold" /> Réessayer
      </button>
    </div>
  );
}
