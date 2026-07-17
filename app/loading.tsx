import { PiggyBank } from "@phosphor-icons/react/ssr";
import Spinner from "@/app/components/Spinner";

export default function Loading() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-gradient-to-b from-brand-800 via-brand-900 to-brand-950">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20 backdrop-blur">
        <PiggyBank size={38} weight="duotone" className="text-white" />
      </div>
      <Spinner size={24} className="text-white/70" />
    </div>
  );
}
