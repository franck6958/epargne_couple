import Spinner from "@/app/components/Spinner";

export default function Loading() {
  return (
    <div className="flex h-[50dvh] items-center justify-center text-brand-600">
      <Spinner size={28} />
    </div>
  );
}
