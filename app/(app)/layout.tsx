import Link from "next/link";
import { SignOut, UserPlus } from "@phosphor-icons/react/ssr";
import { requireUser, partnerOf } from "@/lib/dal";
import { logout } from "@/app/actions/auth";
import PushManager from "@/app/components/PushManager";
import BottomNav from "@/app/components/BottomNav";
import Avatar from "@/app/components/Avatar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const partner = partnerOf(user);

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col">
      <header className="sticky top-0 z-10 border-b border-slate-200/70 bg-white/80 px-4 py-3 pt-[calc(env(safe-area-inset-top)+0.75rem)] backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <Link href="/couple" className="flex min-w-0 items-center gap-2.5">
            <Avatar name={user.name} src={user.image} size={38} />
            <div className="min-w-0">
              <p className="text-[11px] text-slate-400">Bonjour</p>
              <p className="truncate text-sm font-semibold text-slate-800">{user.name}</p>
            </div>
          </Link>
          <div className="flex shrink-0 items-center gap-2">
            <PushManager />
            <form action={logout}>
              <button
                type="submit"
                aria-label="Déconnexion"
                title="Déconnexion"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 text-slate-500 transition hover:bg-slate-50 hover:text-slate-700"
              >
                <SignOut size={18} weight="duotone" />
              </button>
            </form>
          </div>
        </div>
        {!partner && (
          <Link
            href="/couple"
            className="mt-2 flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800"
          >
            <UserPlus size={18} weight="duotone" className="shrink-0" />
            <span>
              Votre partenaire n&apos;a pas encore rejoint —{" "}
              <span className="font-semibold underline">partager le code d&apos;invitation</span>
            </span>
          </Link>
        )}
      </header>

      <main className="flex-1 px-4 pb-24 pt-4">{children}</main>

      <BottomNav />
    </div>
  );
}
