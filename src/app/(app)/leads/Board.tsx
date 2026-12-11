"use client";

import { useMemo, useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { Star, Clock, Ban, Search, Eye } from "lucide-react";
import { STAGES, type StageId } from "@/lib/constants";
import type { Lead } from "@/lib/types";
import { cn, dataBR, hojeISO, isSiteSocial } from "@/lib/utils";
import { ScoreBadge } from "@/components/ScoreBadge";
import { moverEtapaAction } from "./actions";

type CardLead = Pick<
  Lead,
  "id" | "nome" | "nicho" | "cidade" | "stage" | "score" | "nota" | "avaliacoes" | "site" | "proxima_acao" | "nao_contatar" | "previa_vistas"
>;

export function Board({ leads }: { leads: CardLead[] }) {
  const [busca, setBusca] = useState("");
  const [nicho, setNicho] = useState("");
  const [arrastando, setArrastando] = useState<string | null>(null);
  const [sobre, setSobre] = useState<StageId | null>(null);
  const [, startTransition] = useTransition();
  const [otimista, mover] = useOptimistic(leads, (estado, { id, stage }: { id: string; stage: StageId }) =>
    estado.map((l) => (l.id === id ? { ...l, stage } : l)),
  );

  const nichos = useMemo(() => [...new Set(leads.map((l) => l.nicho).filter(Boolean))] as string[], [leads]);
  const hoje = hojeISO();

  const filtrados = otimista.filter(
    (l) =>
      (!nicho || l.nicho === nicho) &&
      (!busca || l.nome.toLowerCase().includes(busca.toLowerCase()) || (l.cidade ?? "").toLowerCase().includes(busca.toLowerCase())),
  );

  function soltar(stage: StageId) {
    const id = arrastando;
    setArrastando(null);
    setSobre(null);
    if (!id) return;
    const lead = otimista.find((l) => l.id === id);
    if (!lead || lead.stage === stage) return;
    startTransition(async () => {
      mover({ id, stage });
      await moverEtapaAction(id, stage);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <div className="relative w-64">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input className="input pl-8" placeholder="Buscar empresa ou cidade" value={busca} onChange={(e) => setBusca(e.target.value)} />
        </div>
        <select className="input w-auto" value={nicho} onChange={(e) => setNicho(e.target.value)}>
          <option value="">Todos os nichos</option>
          {nichos.map((n) => (
            <option key={n}>{n}</option>
          ))}
        </select>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-4">
        {STAGES.map((s) => {
          const itens = filtrados
            .filter((l) => l.stage === s.id)
            .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
          return (
            <section
              key={s.id}
              onDragOver={(e) => {
                e.preventDefault();
                setSobre(s.id);
              }}
              onDragLeave={() => setSobre((v) => (v === s.id ? null : v))}
              onDrop={() => soltar(s.id)}
              className={cn(
                "flex w-64 shrink-0 flex-col rounded-xl bg-slate-100/80 p-2 transition",
                sobre === s.id && "bg-brand-100 ring-2 ring-brand-500",
              )}
            >
              <header className="mb-2 flex items-center justify-between px-1">
                <span className={cn("badge", s.color)}>{s.label}</span>
                <span className="text-xs text-slate-500">{itens.length}</span>
              </header>
              <div className="flex min-h-24 flex-col gap-2">
                {itens.map((l) => {
                  const atrasado = l.proxima_acao && l.proxima_acao <= hoje && !["fechado", "perdido"].includes(l.stage);
                  return (
                    <Link
                      key={l.id}
                      href={`/leads/${l.id}`}
                      draggable
                      onDragStart={() => setArrastando(l.id)}
                      onDragEnd={() => setArrastando(null)}
                      className={cn(
                        "card block cursor-grab p-3 text-sm hover:border-brand-500 active:cursor-grabbing",
                        arrastando === l.id && "opacity-40",
                      )}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium leading-tight">{l.nome}</span>
                        <ScoreBadge score={l.score} />
                      </div>
                      <div className="mt-1 text-xs text-slate-500">
                        {[l.nicho, l.cidade?.split(",")[0]].filter(Boolean).join(" · ")}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                        {(!l.site || isSiteSocial(l.site)) && <span className="badge bg-rose-50 text-rose-700">Sem site</span>}
                        {l.nota != null && (
                          <span className="flex items-center gap-0.5 text-slate-500">
                            <Star size={11} className="fill-amber-400 text-amber-400" />
                            {l.nota} ({l.avaliacoes ?? 0})
                          </span>
                        )}
                        {l.previa_vistas > 0 && (
                          <span className="badge bg-emerald-100 text-emerald-700" title="O cliente abriu a prévia do site">
                            <Eye size={10} /> Viu a prévia
                          </span>
                        )}
                        {l.nao_contatar && (
                          <span className="badge bg-slate-200 text-slate-600">
                            <Ban size={10} /> Não contatar
                          </span>
                        )}
                        {l.proxima_acao && !["fechado", "perdido"].includes(l.stage) && (
                          <span className={cn("flex items-center gap-0.5", atrasado ? "font-medium text-rose-600" : "text-slate-500")}>
                            <Clock size={11} /> {dataBR(l.proxima_acao)}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
