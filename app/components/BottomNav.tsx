"use client";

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

export default function BottomNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 mx-auto max-w-lg border-t border-slate-200/70 bg-white/85 backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
      <ul className="grid grid-cols-5 px-2">
        {items.map((it) => {
          const active = pathname === it.href;
          const Ico = it.icon;
          return (
            <li key={it.href}>
              <Link
                href={it.href}
                className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium"
              >
                <span
                  className={`flex h-9 w-14 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-brand-50 text-brand-700" : "text-slate-400"
                  }`}
                >
                  <Ico size={24} weight={active ? "fill" : "duotone"} />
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
