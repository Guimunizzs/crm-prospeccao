import Link from "next/link";
import { Clock, Search, TrendingUp, Users, MessageCircle, Trophy, ArrowRight } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { STAGES } from "@/lib/constants";
import { brl, cn, dataBR, diasAtrasISO, hojeISO, mesDe } from "@/lib/utils";
import { ScoreBadge } from "@/components/ScoreBadge";

export default async function Painel() {
  const supabase = await createClient();
  const hoje = hojeISO();
  const inicioMes = `${hoje.slice(0, 7)}-01`;
  const ha30 = diasAtrasISO(30);

  const [{ data: leads }, { count: msgs30 }, { data: settings }] = await Promise.all([
    supabase
      .from("leads")
      .select("id, nome, nicho, cidade, stage, score, proxima_acao, valor, valor_fechado, fechado_em, nao_contatar, created_at")
      .limit(5000),
    supabase.from("activities").select("id", { count: "exact", head: true }).eq("tipo", "mensagem").gte("created_at", ha30),
    supabase.from("settings").select("nome").maybeSingle(),
  ]);

  const todos = leads ?? [];
  const porEtapa = Object.fromEntries(STAGES.map((s) => [s.id, todos.filter((l) => l.stage === s.id).length]));
  const contatados = todos.filter((l) => l.stage !== "novo").length;
  const responderam = todos.filter((l) => ["respondeu", "reuniao", "proposta", "fechado"].includes(l.stage)).length;
  const taxaResposta = contatados ? Math.round((responderam / contatados) * 100) : 0;
  const fechadosMes = todos.filter((l) => l.stage === "fechado" && l.fechado_em && mesDe(l.fechado_em) === inicioMes.slice(0, 7));
  const receitaMes = fechadosMes.reduce((s, l) => s + (Number(l.valor_fechado ?? l.valor) || 0), 0);
  const pipeline = todos
    .filter((l) => ["reuniao", "proposta"].includes(l.stage))
    .reduce((s, l) => s + (Number(l.valor) || 0), 0);

  const followups = todos
    .filter((l) => l.proxima_acao && l.proxima_acao <= hoje && !["fechado", "perdido"].includes(l.stage) && !l.nao_contatar)
    .sort((a, b) => (a.proxima_acao! < b.proxima_acao! ? -1 : 1));

  const oportunidades = todos
    .filter((l) => l.stage === "novo" && !l.nao_contatar)
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1))
    .slice(0, 8);

  const kpis = [
    { label: "Leads no funil", valor: todos.length, icon: Users, extra: `${porEtapa.novo ?? 0} ainda não abordados` },
    { label: "Mensagens (30 dias)", valor: msgs30 ?? 0, icon: MessageCircle, extra: `${contatados} empresas contatadas` },
    { label: "Taxa de resposta", valor: `${taxaResposta}%`, icon: TrendingUp, extra: `${responderam} responderam` },
    { label: "Fechado no mês", valor: brl(receitaMes), icon: Trophy, extra: `${fechadosMes.length} site(s) · ${brl(pipeline)} em negociação` },
  ];

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Olá{settings?.nome ? `, ${settings.nome.split(" ")[0]}` : ""}!</h1>
          <p className="text-sm text-slate-500">
            {followups.length
              ? `Você tem ${followups.length} follow-up(s) para hoje.`
              : "Nenhum follow-up pendente hoje. Bora prospectar?"}
          </p>
        </div>
        <Link href="/prospectar" className="btn-primary">
          <Search size={16} /> Prospectar
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map(({ label, valor, icon: Icon, extra }) => (
          <div key={label} className="card p-4">
            <div className="flex items-center justify-between text-sm text-slate-500">
              {label} <Icon size={16} />
            </div>
            <div className="mt-2 text-2xl font-semibold">{valor}</div>
            <div className="mt-1 text-xs text-slate-500">{extra}</div>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <p className="mb-3 text-sm font-medium">Funil</p>
        <div className="flex h-3 overflow-hidden rounded-full bg-slate-100">
          {STAGES.map((s) => {
            const n = porEtapa[s.id] ?? 0;
            if (!n) return null;
            return <div key={s.id} className={cn(s.color.split(" ")[0], "border-r border-white")} style={{ width: `${(n / Math.max(todos.length, 1)) * 100}%` }} title={`${s.label}: ${n}`} />;
          })}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {STAGES.map((s) => (
            <span key={s.id} className={cn("badge", s.color)}>
              {s.label}: {porEtapa[s.id] ?? 0}
            </span>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="card">
          <header className="flex items-center gap-2 border-b border-slate-200 p-4 font-semibold">
            <Clock size={16} /> Follow-ups de hoje
          </header>
          <ul className="divide-y divide-slate-100">
            {followups.slice(0, 12).map((l) => (
              <li key={l.id}>
                <Link href={`/leads/${l.id}`} className="flex items-center justify-between gap-3 p-3 hover:bg-slate-50">
                  <div>
                    <div className="text-sm font-medium">{l.nome}</div>
                    <div className="text-xs text-slate-500">
                      {STAGES.find((s) => s.id === l.stage)?.label} · {l.nicho}
                    </div>
                  </div>
                  <span className={cn("text-xs", l.proxima_acao! < hoje ? "font-medium text-rose-600" : "text-slate-500")}>
                    {l.proxima_acao! < hoje ? `Atrasado (${dataBR(l.proxima_acao)})` : "Hoje"}
                  </span>
                </Link>
              </li>
            ))}
            {!followups.length && <li className="p-6 text-center text-sm text-slate-500">Tudo em dia ✨</li>}
          </ul>
        </section>

        <section className="card">
          <header className="flex items-center justify-between border-b border-slate-200 p-4">
            <span className="font-semibold">Melhores oportunidades para abordar</span>
            <Link href="/leads" className="flex items-center gap-1 text-xs text-brand-600 hover:underline">
              Ver funil <ArrowRight size={12} />
            </Link>
          </header>
          <ul className="divide-y divide-slate-100">
            {oportunidades.map((l) => (
              <li key={l.id}>
                <Link href={`/leads/${l.id}`} className="flex items-center justify-between gap-3 p-3 hover:bg-slate-50">
                  <div>
                    <div className="text-sm font-medium">{l.nome}</div>
                    <div className="text-xs text-slate-500">{[l.nicho, l.cidade?.split(",")[0]].filter(Boolean).join(" · ")}</div>
                  </div>
                  <ScoreBadge score={l.score} />
                </Link>
              </li>
            ))}
            {!oportunidades.length && (
              <li className="p-6 text-center text-sm text-slate-500">
                Nenhum lead novo. <Link href="/prospectar" className="text-brand-600 underline">Buscar empresas</Link>
              </li>
            )}
          </ul>
        </section>
      </div>
    </div>
  );
}
