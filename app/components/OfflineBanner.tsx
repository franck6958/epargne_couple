"use client";

import { useSyncExternalStore } from "react";
import { WifiSlash } from "@phosphor-icons/react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

const getSnapshot = () => navigator.onLine;
const getServerSnapshot = () => true;

export default function OfflineBanner() {
  const online = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  if (online) return null;

  return (
    <div className="sticky top-0 z-30 flex items-center justify-center gap-2 bg-slate-800 px-4 py-2 text-center text-xs font-medium text-white">
      <WifiSlash size={16} weight="bold" />
      Hors connexion — vous voyez la dernière version enregistrée, les actions reprendront au retour du réseau.
    </div>
  );
}
