import { createClient } from "@/lib/supabase/server";
import { ProspectSearch } from "./ProspectSearch";

export const maxDuration = 60;

export default async function ProspectarPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("cidade_base").maybeSingle();

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Prospectar</h1>
        <p className="text-sm text-slate-500">
          Busque empresas no Google Maps por nicho e cidade. Quem não tem site aparece primeiro.
        </p>
      </header>
      <ProspectSearch cidadeBase={data?.cidade_base || "Cerquilho, SP"} />
    </div>
  );
}
