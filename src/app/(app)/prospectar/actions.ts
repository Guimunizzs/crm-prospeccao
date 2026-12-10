"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/supabase/server";
import { buscarEmpresas } from "@/lib/places";
import { diagnosticarSite } from "@/lib/diagnose";
import type { PlaceResult } from "@/lib/types";
import { instagramHandle, isCelular, toWhatsappNumber } from "@/lib/utils";

export async function buscarAction(
  nichos: string[],
  cidades: string[],
): Promise<{ resultados?: PlaceResult[]; erro?: string }> {
  try {
    const { supabase } = await requireUser();
    if (!nichos.length || !cidades.length) return { erro: "Escolha pelo menos um nicho e uma cidade." };
    if (nichos.length * cidades.length > 12)
      return { erro: "Muitas combinações de uma vez (máx. 12 nicho × cidade). Divida a busca." };

    const buscas = nichos.flatMap((n) => cidades.map((c) => buscarEmpresas(n, c, 2)));
    const listas = await Promise.all(buscas);

    // remove duplicados (mesma empresa em buscas diferentes)
    const mapa = new Map<string, PlaceResult>();
    for (const r of listas.flat()) if (!mapa.has(r.place_id)) mapa.set(r.place_id, r);
    const resultados = [...mapa.values()];

    // marca os que já estão no CRM
    const ids = resultados.map((r) => r.place_id);
    if (ids.length) {
      const { data } = await supabase.from("leads").select("place_id").in("place_id", ids);
      const existentes = new Set((data ?? []).map((d) => d.place_id));
      resultados.forEach((r) => (r.jaImportado = existentes.has(r.place_id)));
    }

    // sem site primeiro, depois mais avaliações (empresa ativa = cliente com potencial)
    resultados.sort(
      (a, b) => (b.scorePrevio ?? 0) - (a.scorePrevio ?? 0) || (b.avaliacoes ?? 0) - (a.avaliacoes ?? 0),
    );
    return { resultados };
  } catch (e) {
    return { erro: (e as Error).message };
  }
}

async function emLotes<T, R>(itens: T[], tamanho: number, fn: (item: T) => Promise<R>) {
  const out: R[] = [];
  for (let i = 0; i < itens.length; i += tamanho) {
    out.push(...(await Promise.all(itens.slice(i, i + tamanho).map(fn))));
  }
  return out;
}

export async function importarAction(
  selecionados: PlaceResult[],
  diagnosticar: boolean,
): Promise<{ importados?: number; erro?: string }> {
  try {
    const { supabase } = await requireUser();
    if (!selecionados.length) return { erro: "Nenhuma empresa selecionada." };

    const linhas = await emLotes(selecionados, 6, async (p) => {
      const base = {
        place_id: p.place_id,
        nome: p.nome,
        nicho: p.nicho,
        categoria: p.categoria,
        endereco: p.endereco,
        cidade: p.cidade,
        telefone: p.telefone,
        whatsapp: isCelular(p.telefoneInternacional ?? p.telefone)
          ? toWhatsappNumber(p.telefoneInternacional ?? p.telefone)
          : null,
        site: p.site,
        nota: p.nota,
        avaliacoes: p.avaliacoes,
        maps_url: p.maps_url,
        score: p.scorePrevio,
        stage: "novo" as const,
      };
      if (!diagnosticar) return base;
      // diagnóstico rápido (sem PageSpeed, que é lento) — o completo roda na ficha do lead
      const { diagnostico, score } = await diagnosticarSite(p.site, { pageSpeed: false });
      return {
        ...base,
        score,
        diagnostico,
        diagnosticado_em: new Date().toISOString(),
        instagram: instagramHandle(diagnostico.instagramEncontrado ?? null),
        email: diagnostico.emailEncontrado ?? null,
      };
    });

    const { data, error } = await supabase
      .from("leads")
      .upsert(linhas, { onConflict: "user_id,place_id", ignoreDuplicates: true })
      .select("id");
    if (error) return { erro: error.message };

    revalidatePath("/leads");
    revalidatePath("/");
    return { importados: data?.length ?? 0 };
  } catch (e) {
    return { erro: (e as Error).message };
  }
}
