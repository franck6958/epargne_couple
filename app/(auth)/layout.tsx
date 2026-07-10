import { PiggyBank } from "@phosphor-icons/react/ssr";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-brand-800 via-brand-900 to-brand-950 px-5 py-10">
      {/* halos décoratifs */}
      <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl" />
      <div className="pointer-events-none absolute bottom-0 right-0 h-56 w-56 rounded-full bg-gold-400/10 blur-3xl" />

      <div className="relative w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
            <PiggyBank size={38} weight="duotone" className="text-white" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Épargne à Deux</h1>
          <div className="rule-gold mx-auto my-3 w-24" />
          <p className="text-sm text-brand-100">Votre épargne commune, en toute transparence.</p>
        </div>
        {children}
      </div>
    </div>
  );
}
