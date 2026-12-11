import Link from "next/link";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Lead } from "@/lib/types";
import { hojeISO } from "@/lib/utils";
import { linkPrevia, origemSite } from "@/lib/url";
import { Fila } from "./Fila";

const LIMITE = 20;

export default async function AbordarPage() {
  const supabase = await createClient();
  const hoje = hojeISO();

  const [{ data: followups }, { data: novos }, { count: enviadosHoje }] = await Promise.all([
    // 1º: follow-ups vencidos (quem já foi abordado e está esperando o próximo contato)
    supabase
      .from("leads")
      .select("*")
      .eq("nao_contatar", false)
      .not("stage", "in", "(fechado,perdido)")
      .lte("proxima_acao", hoje)
      .order("proxima_acao", { ascending: true })
      .limit(LIMITE),
    // 2º: leads novos, com maior oportunidade primeiro
    supabase
      .from("leads")
      .select("*")
      .eq("nao_contatar", false)
      .eq("stage", "novo")
      .is("proxima_acao", null)
      .order("score", { ascending: false, nullsFirst: false })
      .order("avaliacoes", { ascending: false, nullsFirst: false })
      .limit(LIMITE),
    supabase
      .from("activities")
      .select("id", { count: "exact", head: true })
      .eq("tipo", "mensagem")
      .gte("created_at", `${hoje}T03:00:00Z`),
  ]);

  const vistos = new Set<string>();
  const fila = [...((followups ?? []) as Lead[]), ...((novos ?? []) as Lead[])]
    .filter((l) => (vistos.has(l.id) ? false : (vistos.add(l.id), true)))
    .slice(0, LIMITE);

  const origem = await origemSite();
  const itens = fila.map((l) => ({
    lead: l,
    previaUrl: l.previa_token && l.previa ? linkPrevia(origem, l.previa_token) : null,
  }));

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Modo abordagem</h1>
        <p className="text-sm text-slate-500">
          Um lead por vez, com a mensagem já escrita. Envie, e o próximo aparece sozinho. Primeiro os follow-ups do dia,
          depois os novos com maior oportunidade.
        </p>
      </header>
      {itens.length ? (
        <Fila itens={itens} enviadosHoje={enviadosHoje ?? 0} />
      ) : (
        <div className="card p-10 text-center">
          <p className="font-medium">Nada na fila agora 🎉</p>
          <p className="mt-1 text-sm text-slate-500">Sem follow-ups pendentes e sem leads novos para abordar.</p>
          <Link href="/prospectar" className="btn-primary mt-4">
            <Search size={16} /> Buscar novas empresas
          </Link>
        </div>
      )}
    </div>
  );
}
