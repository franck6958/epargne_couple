"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChartPieSlice,
  PlusCircle,
  SealCheck,
  ClockCounterClockwise,
  ChatCircleDots,
  type Icon,
} from "@phosphor-icons/react";

const items: { href: string; label: string; icon: Icon }[] = [
  { href: "/dashboard", label: "Tableau", icon: ChartPieSlice },
  { href: "/declarer", label: "Déclarer", icon: PlusCircle },
  { href: "/valider", label: "Valider", icon: SealCheck },
  { href: "/messages", label: "Messages", icon: ChatCircleDots },
  { href: "/historique", label: "Historique", icon: ClockCounterClockwise },
];

export default function BottomNav({ initialUnread = 0 }: { initialUnread?: number }) {
  const pathname = usePathname();
  const [unread, setUnread] = useState(initialUnread);

  // Sur la page de messagerie, on lit déjà : le badge reste à zéro (valeur dérivée,
  // pas de setState dans l'effet).
  const displayUnread = pathname === "/messages" ? 0 : unread;

  // Badge « non lus » : sondage léger, mis en pause hors visibilité et sur /messages.
  useEffect(() => {
    if (pathname === "/messages") return;
    let timer: ReturnType<typeof setInterval> | null = null;
    const tick = async () => {
      try {
        const res = await fetch("/api/messages/unread", { cache: "no-store" });
        if (res.ok) {
          const data: { count?: number } = await res.json();
          setUnread(data.count ?? 0);
        }
      } catch {
        /* réseau indisponible : on réessaiera au prochain tick */
      }
    };
    const start = () => {
      if (timer) return;
      tick();
      timer = setInterval(tick, 5000);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    const onVisibility = () => (document.hidden ? stop() : start());

    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pathname]);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-lg border-t border-slate-200/70 bg-white/85 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-5 px-2">
        {items.map((it) => {
          const active = pathname === it.href;
          const Ico = it.icon;
          const showBadge = it.href === "/messages" && displayUnread > 0;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium"
              >
                <span
                  className={`relative flex h-9 w-14 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-brand-50 text-brand-700" : "text-slate-400"
                  }`}
                >
                  <Ico size={24} weight={active ? "fill" : "duotone"} />
                  {showBadge && (
                    <span className="absolute right-2.5 top-0.5 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
                      {displayUnread > 9 ? "9+" : displayUnread}
                    </span>
                  )}
                </span>
                <span className={active ? "text-brand-700" : "text-slate-400"}>{it.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
