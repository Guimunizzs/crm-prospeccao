import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Board } from "./Board";

export default async function LeadsPage() {
  const supabase = await createClient();
  const { data: leads } = await supabase
    .from("leads")
    .select("id, nome, nicho, cidade, stage, score, nota, avaliacoes, site, proxima_acao, nao_contatar, valor, valor_fechado")
    .order("created_at", { ascending: false })
    .limit(1000);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Funil de leads</h1>
          <p className="text-sm text-slate-500">Arraste os cards entre as etapas. Clique para abrir a ficha e abordar.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/prospectar" className="btn-secondary">
            <Search size={16} /> Prospectar
          </Link>
          <Link href="/leads/novo" className="btn-primary">
            <Plus size={16} /> Novo lead
          </Link>
        </div>
      </header>
      {leads && leads.length > 0 ? (
        <Board leads={leads} />
      ) : (
        <div className="card p-10 text-center">
          <p className="font-medium">Seu funil está vazio.</p>
          <p className="mt-1 text-sm text-slate-500">Comece buscando empresas de Cerquilho no Google Maps.</p>
          <Link href="/prospectar" className="btn-primary mt-4">
            <Search size={16} /> Prospectar agora
          </Link>
        </div>
      )}
    </div>
  );
}
