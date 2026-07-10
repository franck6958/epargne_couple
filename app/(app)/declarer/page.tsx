import { requireUser } from "@/lib/dal";
import DeclareForm from "./DeclareForm";

export default async function DeclarerPage() {
  await requireUser();
  return (
    <div>
      <h1 className="mb-4 text-lg font-bold text-slate-800">Déclarer une épargne</h1>
      <DeclareForm />
    </div>
  );
}
