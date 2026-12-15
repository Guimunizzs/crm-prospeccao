import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Star, MapPin, Globe, Camera, Phone, Mail, MessageCircle, ExternalLink } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import type { Activity, Lead, Pagamento } from "@/lib/types";
import { dataHoraBR, instagramHandle, instagramLink, toWhatsappNumber, whatsappLink } from "@/lib/utils";
import { Composer } from "./Composer";
import { VendaPanel } from "./VendaPanel";
import { DiagnosePanel } from "./DiagnosePanel";
import { AddActivity, DeleteLead, LeadForm, StageSelect } from "./LeadControls";

const TIPO_LABEL: Record<string, string> = {
  mensagem: "Mensagem enviada",
  resposta: "Respondeu",
  ligacao: "Ligação",
  reuniao: "Reunião",
  proposta: "Proposta enviada",
  nota: "Nota",
  etapa: "Etapa",
  diagnostico: "Diagnóstico",
};

export default async function LeadPage({ params }: PageProps<"/leads/[id]">) {
  const { id } = await params;
  const supabase = await createClient();
  const [{ data: lead }, { data: atividades }, { data: pagamentos }] = await Promise.all([
    supabase.from("leads").select("*").eq("id", id).maybeSingle(),
    supabase.from("activities").select("*").eq("lead_id", id).order("created_at", { ascending: false }).limit(100),
    supabase.from("pagamentos").select("*").eq("lead_id", id).order("data", { ascending: false }),
  ]);
  if (!lead) notFound();
  const l = lead as Lead;
  const numero = l.whatsapp ?? toWhatsappNumber(l.telefone);

  const links = [
    l.maps_url && { href: l.maps_url, icon: MapPin, label: "Google Maps" },
    l.site && { href: l.site, icon: Globe, label: l.site.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").slice(0, 30) },
    l.instagram && { href: instagramLink(l.instagram)!, icon: Camera, label: `@${instagramHandle(l.instagram)}` },
    numero && { href: whatsappLink(numero), icon: MessageCircle, label: "WhatsApp" },
    l.telefone && { href: `tel:${l.telefone.replace(/\D/g, "")}`, icon: Phone, label: l.telefone },
    l.email && { href: `mailto:${l.email}`, icon: Mail, label: l.email },
  ].filter(Boolean) as { href: string; icon: typeof MapPin; label: string }[];

  return (
    <div className="space-y-6">
      <Link href="/leads" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft size={14} /> Funil
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">{l.nome}</h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-slate-500">
            {[l.nicho ?? l.categoria, l.cidade].filter(Boolean).join(" · ")}
            {l.nota != null && (
              <span className="flex items-center gap-1">
                <Star size={13} className="fill-amber-400 text-amber-400" /> {l.nota} ({l.avaliacoes ?? 0} avaliações)
              </span>
            )}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {links.map(({ href, icon: Icon, label }) => (
              <a key={href} href={href} target="_blank" rel="noreferrer" className="badge border border-slate-200 bg-white py-1 text-slate-700 hover:border-brand-500">
                <Icon size={12} /> {label} <ExternalLink size={10} className="text-slate-400" />
              </a>
            ))}
          </div>
        </div>
        <StageSelect id={l.id} nome={l.nome} stage={l.stage} valorProposta={l.valor} />
      </header>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          {(l.stage === "fechado" || l.valor_fechado != null) && (
            <section className="card border-emerald-200 p-5">
              <h2 className="mb-3 font-semibold">Venda e pagamentos</h2>
              <VendaPanel
                key={`${l.updated_at}-${pagamentos?.length ?? 0}`}
                leadId={l.id}
                valorFechado={l.valor_fechado}
                mensalidade={l.mensalidade}
                fechadoEm={l.fechado_em}
                pagamentos={(pagamentos ?? []) as Pagamento[]}
              />
            </section>
          )}

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Abordagem</h2>
            <Composer lead={l} temIA={!!process.env.ANTHROPIC_API_KEY} />
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Diagnóstico do site</h2>
            <DiagnosePanel leadId={l.id} diagnostico={l.diagnostico} score={l.score} quando={l.diagnosticado_em} />
          </section>

          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Histórico</h2>
            <AddActivity id={l.id} />
            <ol className="mt-4 space-y-3">
              {((atividades ?? []) as Activity[]).map((a) => (
                <li key={a.id} className="border-l-2 border-slate-200 pl-3">
                  <div className="text-xs text-slate-500">
                    <span className="font-medium text-slate-700">{TIPO_LABEL[a.tipo] ?? a.tipo}</span>
                    {a.canal && ` · ${a.canal}`} · {dataHoraBR(a.created_at)}
                  </div>
                  {a.conteudo && <p className="mt-0.5 whitespace-pre-line text-sm text-slate-700">{a.conteudo}</p>}
                </li>
              ))}
              {!atividades?.length && <li className="text-sm text-slate-500">Nenhuma atividade ainda.</li>}
            </ol>
          </section>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <section className="card p-5">
            <h2 className="mb-3 font-semibold">Dados do lead</h2>
            <LeadForm key={l.updated_at} lead={l} />
          </section>
          <DeleteLead id={l.id} />
        </div>
      </div>
    </div>
  );
}
