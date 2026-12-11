"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/supabase/server";
import { FOLLOWUP_DAYS, STAGE_IDS, stageLabel, type MessageKind, type StageId } from "@/lib/constants";
import { gerarMensagemIA } from "@/lib/messages";
import { gerarConteudoPrevia, novoToken } from "@/lib/previa";
import { linkPrevia, origemSite } from "@/lib/url";
import type { Lead, Settings } from "@/lib/types";
import { hojeISO, instagramHandle, scorePrevio, toWhatsappNumber } from "@/lib/utils";

function revalidar(id?: string) {
  revalidatePath("/leads");
  revalidatePath("/");
  revalidatePath("/abordar");
  if (id) revalidatePath(`/leads/${id}`);
}

export async function moverEtapaAction(id: string, stage: StageId) {
  if (!STAGE_IDS.includes(stage)) return { erro: "Etapa inválida." };
  const { supabase } = await requireUser();
  const update: Record<string, unknown> = { stage };
  if (stage === "fechado") update.fechado_em = new Date().toISOString();
  if (stage === "fechado" || stage === "perdido") update.proxima_acao = null;
  const { error } = await supabase.from("leads").update(update).eq("id", id);
  if (error) return { erro: error.message };
  await supabase.from("activities").insert({ lead_id: id, tipo: "etapa", conteudo: `Movido para ${stageLabel(stage)}` });
  revalidar(id);
  return { ok: true };
}

export async function salvarLeadAction(id: string, form: FormData) {
  const { supabase } = await requireUser();
  const txt = (k: string) => {
    const v = String(form.get(k) ?? "").trim();
    return v || null;
  };
  const num = (k: string) => {
    const v = String(form.get(k) ?? "").replace(/\./g, "").replace(",", ".").trim();
    return v ? Number(v) : null;
  };
  const update = {
    nome: txt("nome") ?? "Sem nome",
    nicho: txt("nicho"),
    telefone: txt("telefone"),
    whatsapp: toWhatsappNumber(txt("whatsapp")),
    instagram: instagramHandle(txt("instagram")),
    email: txt("email"),
    site: txt("site"),
    valor: num("valor"),
    proxima_acao: txt("proxima_acao"),
    notas: txt("notas"),
    motivo_perda: txt("motivo_perda"),
    nao_contatar: form.get("nao_contatar") === "on",
  };
  const { error } = await supabase.from("leads").update(update).eq("id", id);
  if (error) return { erro: error.message };
  revalidar(id);
  return { ok: true };
}

export async function gerarMensagemAction(
  id: string,
  tipo: MessageKind,
  canal: "whatsapp" | "instagram" | "email",
): Promise<{ texto?: string; erro?: string }> {
  try {
    const { supabase } = await requireUser();
    const [{ data: lead }, { data: settings }] = await Promise.all([
      supabase.from("leads").select("*").eq("id", id).single(),
      supabase.from("settings").select("*").maybeSingle(),
    ]);
    if (!lead) return { erro: "Lead não encontrado." };
    const l = lead as Lead;
    const previaUrl = l.previa_token && l.previa ? linkPrevia(await origemSite(), l.previa_token) : null;
    const texto = await gerarMensagemIA(l, settings as Settings | null, tipo, canal, previaUrl);
    return { texto };
  } catch (e) {
    return { erro: (e as Error).message };
  }
}

/** Registra que a mensagem foi enviada e agenda o próximo follow-up. */
export async function registrarEnvioAction(id: string, canal: string, texto: string, tipo: MessageKind) {
  const { supabase } = await requireUser();
  const { data: lead } = await supabase.from("leads").select("stage, followups").eq("id", id).single();
  if (!lead) return { erro: "Lead não encontrado." };

  const followups = (lead.followups ?? 0) + 1;
  const dias = FOLLOWUP_DAYS[Math.min(followups - 1, FOLLOWUP_DAYS.length - 1)];
  const update: Record<string, unknown> = {
    followups,
    proxima_acao: tipo === "ultimo" ? null : hojeISO(dias),
  };
  if (lead.stage === "novo") update.stage = "abordado";

  await supabase.from("leads").update(update).eq("id", id);
  await supabase.from("activities").insert({ lead_id: id, tipo: "mensagem", canal, conteudo: texto });
  revalidar(id);
  return { ok: true };
}

export async function adicionarAtividadeAction(id: string, tipo: string, conteudo: string, canal?: string) {
  const { supabase } = await requireUser();
  if (!conteudo.trim()) return { erro: "Escreva algo." };
  await supabase.from("activities").insert({ lead_id: id, tipo, conteudo: conteudo.trim(), canal: canal ?? null });

  // Respondeu? avança o funil automaticamente
  if (tipo === "resposta") {
    const { data: lead } = await supabase.from("leads").select("stage").eq("id", id).single();
    if (lead && (lead.stage === "novo" || lead.stage === "abordado")) {
      await supabase.from("leads").update({ stage: "respondeu", proxima_acao: hojeISO(1) }).eq("id", id);
    }
  }
  revalidar(id);
  return { ok: true };
}

export async function criarLeadAction(form: FormData) {
  const { supabase } = await requireUser();
  const txt = (k: string) => {
    const v = String(form.get(k) ?? "").trim();
    return v || null;
  };
  const site = txt("site");
  const { data, error } = await supabase
    .from("leads")
    .insert({
      nome: txt("nome") ?? "Sem nome",
      nicho: txt("nicho"),
      cidade: txt("cidade"),
      telefone: txt("telefone"),
      whatsapp: toWhatsappNumber(txt("whatsapp") ?? txt("telefone")),
      instagram: instagramHandle(txt("instagram")),
      email: txt("email"),
      site,
      notas: txt("notas"),
      score: scorePrevio(site),
    })
    .select("id")
    .single();
  if (error) throw new Error(error.message);
  revalidar();
  redirect(`/leads/${data.id}`);
}

export async function excluirLeadAction(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("leads").delete().eq("id", id);
  revalidar();
  redirect("/leads");
}

/** Cria (ou recria) a prévia do site do lead e devolve o link público. */
export async function gerarPreviaAction(id: string): Promise<{ url?: string; erro?: string }> {
  try {
    const { supabase } = await requireUser();
    const { data: lead } = await supabase.from("leads").select("*").eq("id", id).single();
    if (!lead) return { erro: "Lead não encontrado." };
    const l = lead as Lead;
    const conteudo = await gerarConteudoPrevia(l);
    const token = l.previa_token ?? novoToken();
    const { error } = await supabase
      .from("leads")
      .update({ previa: conteudo, previa_token: token, previa_criada_em: new Date().toISOString() })
      .eq("id", id);
    if (error) return { erro: error.message };
    await supabase.from("activities").insert({
      lead_id: id,
      tipo: "nota",
      conteudo: l.previa ? "Prévia do site atualizada." : "Prévia do site criada.",
    });
    revalidar(id);
    return { url: linkPrevia(await origemSite(), token) };
  } catch (e) {
    return { erro: (e as Error).message };
  }
}

export async function marcarNaoContatarAction(id: string) {
  const { supabase } = await requireUser();
  await supabase.from("leads").update({ nao_contatar: true, proxima_acao: null, stage: "perdido", motivo_perda: "Pediu para não ser contatado" }).eq("id", id);
  await supabase.from("activities").insert({ lead_id: id, tipo: "nota", conteudo: "Marcado como não contatar." });
  revalidar(id);
  return { ok: true };
}

/** Adia o lead (some da fila de hoje). */
export async function adiarAction(id: string, dias: number) {
  const { supabase } = await requireUser();
  await supabase.from("leads").update({ proxima_acao: hojeISO(dias) }).eq("id", id);
  revalidar(id);
  return { ok: true };
}
