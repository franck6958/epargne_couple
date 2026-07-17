export default function Loading() {
  return (
    <div className="animate-pulse space-y-5">
      <div className="h-6 w-1/2 rounded bg-slate-100" />
      <div className="space-y-3">
        <div className="h-24 rounded-2xl bg-slate-100" />
        <div className="h-24 rounded-2xl bg-slate-100" />
      </div>
    </div>
  );
}
