"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import {
  MessageCircle,
  Camera,
  SkipForward,
  Clock,
  Ban,
  ExternalLink,
  RefreshCw,
  Loader2,
  Star,
  Wand2,
  AlertTriangle,
  PartyPopper,
  Search,
  XCircle,
} from "lucide-react";
import { MESSAGE_KINDS, type MessageKind } from "@/lib/constants";
import { tipoSugerido } from "@/lib/flow";
import type { Lead } from "@/lib/types";
import { cn, dataBR, hojeISO, instagramLink, isCelular, isSiteSocial, toWhatsappNumber, whatsappLink } from "@/lib/utils";
import { ScoreBadge } from "@/components/ScoreBadge";
import {
  adiarAction,
  gerarMensagemAction,
  gerarPreviaAction,
  marcarNaoContatarAction,
  registrarEnvioAction,
} from "../leads/actions";

type Item = { lead: Lead; previaUrl: string | null };
type Canal = "whatsapp" | "instagram";

function canalPadrao(l: Lead): Canal {
  return l.whatsapp || toWhatsappNumber(l.telefone) ? "whatsapp" : "instagram";
}

export function Fila({ itens: iniciais, enviadosHoje }: { itens: Item[]; enviadosHoje: number }) {
  const [itens, setItens] = useState(iniciais);
  const [idx, setIdx] = useState(0);
  const [textos, setTextos] = useState<Record<string, string>>({});
  const [carregando, setCarregando] = useState<Record<string, boolean>>({});
  const [erros, setErros] = useState<Record<string, string>>({});
  const [canais, setCanais] = useState<Record<string, Canal>>({});
  const [enviados, setEnviados] = useState(0);
  const [pendente, start] = useTransition();
  const pedidos = useRef(new Set<string>());

  const atual = itens[idx];

  const gerar = useCallback(
    async (item: Item, forcar = false, canalEscolhido?: Canal) => {
      const id = item.lead.id;
      if (!forcar && pedidos.current.has(id)) return;
      pedidos.current.add(id);
      setCarregando((c) => ({ ...c, [id]: true }));
      setErros((e) => ({ ...e, [id]: "" }));
      const canal = canalEscolhido ?? canalPadrao(item.lead);
      const r = await gerarMensagemAction(id, tipoSugerido(item.lead), canal);
      if (r.erro) setErros((e) => ({ ...e, [id]: r.erro! }));
      else setTextos((t) => ({ ...t, [id]: r.texto ?? "" }));
      setCarregando((c) => ({ ...c, [id]: false }));
    },
    [],
  );

  // Gera a mensagem do lead atual e já adianta a do próximo
  useEffect(() => {
    const t = setTimeout(() => {
      if (itens[idx]) gerar(itens[idx]);
      if (itens[idx + 1]) gerar(itens[idx + 1]);
    }, 0);
    return () => clearTimeout(t);
  }, [idx, itens, gerar]);

  function proximo() {
    setIdx((i) => i + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (!atual) {
    return (
      <div className="card p-10 text-center">
        <PartyPopper className="mx-auto text-brand-600" size={32} />
        <p className="mt-3 text-lg font-semibold">Fila concluída!</p>
        <p className="mt-1 text-sm text-slate-500">
          {enviados} mensagem(ns) enviada(s) agora · {enviadosHoje + enviados} hoje no total.
        </p>
        <div className="mt-5 flex justify-center gap-2">
          <Link href="/" className="btn-secondary">Ver painel</Link>
          <Link href="/prospectar" className="btn-primary">
            <Search size={16} /> Buscar mais empresas
          </Link>
        </div>
      </div>
    );
  }

  const l = atual.lead;
  const id = l.id;
  const texto = textos[id] ?? "";
  const canal = canais[id] ?? canalPadrao(l);
  const numero = l.whatsapp ?? toWhatsappNumber(l.telefone);
  const tipo: MessageKind = tipoSugerido(l);
  const hoje = hojeISO();
  const atrasado = l.proxima_acao && l.proxima_acao < hoje;
  const semSite = !l.site || isSiteSocial(l.site);

  function enviar() {
    if (!texto) return;
    if (canal === "whatsapp") {
      if (!numero) return;
      window.open(whatsappLink(numero, texto), "_blank", "noopener");
    } else {
      navigator.clipboard.writeText(texto).catch(() => {});
      window.open(
        instagramLink(l.instagram) ?? `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(l.nome)}`,
        "_blank",
        "noopener",
      );
    }
    start(async () => {
      await registrarEnvioAction(id, canal, texto, tipo);
      setEnviados((n) => n + 1);
      proximo();
    });
  }

  function adiar() {
    start(async () => {
      await adiarAction(id, 3);
      proximo();
    });
  }

  function naoContatar() {
    start(async () => {
      await marcarNaoContatarAction(id);
      proximo();
    });
  }

  function criarPrevia() {
    start(async () => {
      const r = await gerarPreviaAction(id);
      if (r.erro) {
        setErros((e) => ({ ...e, [id]: r.erro! }));
        return;
      }
      setItens((lista) => lista.map((it) => (it.lead.id === id ? { ...it, previaUrl: r.url ?? null } : it)));
      await gerar(atual, true, canal); // refaz a mensagem já com o link
    });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-3">
        {/* Progresso */}
        <div className="flex items-center gap-3 text-sm">
          <span className="font-medium">
            {idx + 1} de {itens.length}
          </span>
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
            <div className="h-full bg-brand-600 transition-all" style={{ width: `${(idx / itens.length) * 100}%` }} />
          </div>
          <span className="text-slate-500">{enviadosHoje + enviados} enviada(s) hoje</span>
        </div>

        <div className="card p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-xl font-semibold">{l.nome}</h2>
                <ScoreBadge score={l.score} />
              </div>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-slate-500">
                {[l.nicho, l.cidade?.split(",")[0]].filter(Boolean).join(" · ")}
                {l.nota != null && (
                  <span className="flex items-center gap-1">
                    <Star size={12} className="fill-amber-400 text-amber-400" /> {l.nota} ({l.avaliacoes ?? 0})
                  </span>
                )}
              </p>
            </div>
            <span className={cn("badge", l.followups > 0 ? "bg-violet-100 text-violet-700" : "bg-brand-50 text-brand-700")}>
              {MESSAGE_KINDS.find((k) => k.id === tipo)?.label}
              {atrasado && ` · atrasado desde ${dataBR(l.proxima_acao)}`}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {(["whatsapp", "instagram"] as Canal[]).map((c) => (
              <button
                key={c}
                onClick={() => {
                  if (c === canal) return;
                  setCanais((cs) => ({ ...cs, [id]: c }));
                  gerar(atual, true, c);
                }}
                className={cn(
                  "rounded-full border px-3 py-1 text-xs",
                  canal === c ? "border-brand-600 bg-brand-600 text-white" : "border-slate-300 text-slate-600",
                )}
              >
                {c === "whatsapp" ? "WhatsApp" : "Instagram"}
              </button>
            ))}
            <button className="btn-ghost ml-auto px-2 py-1 text-xs" onClick={() => gerar(atual, true, canal)} disabled={carregando[id]}>
              <RefreshCw size={12} /> Escrever de novo
            </button>
          </div>

          <div className="relative mt-3">
            <textarea
              className="input min-h-48"
              value={texto}
              onChange={(e) => setTextos((t) => ({ ...t, [id]: e.target.value }))}
              placeholder={carregando[id] ? "" : "Escreva a mensagem..."}
            />
            {carregando[id] && (
              <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-lg bg-white/80 text-sm text-slate-500">
                <Loader2 size={16} className="animate-spin" /> Escrevendo a mensagem...
              </div>
            )}
          </div>
          {erros[id] && <p className="mt-2 text-sm text-rose-600">{erros[id]}</p>}
          {canal === "whatsapp" && numero && !isCelular(l.whatsapp ?? l.telefone) && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-amber-700">
              <AlertTriangle size={12} /> Parece telefone fixo, pode não ter WhatsApp.
            </p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {canal === "whatsapp" ? (
              <button className="btn-whatsapp" onClick={enviar} disabled={!texto || !numero || pendente || carregando[id]}>
                <MessageCircle size={16} /> {numero ? "Enviar no WhatsApp e próximo" : "Sem WhatsApp"}
              </button>
            ) : (
              <button className="btn-instagram" onClick={enviar} disabled={!texto || pendente || carregando[id]}>
                <Camera size={16} /> Copiar, abrir Instagram e próximo
              </button>
            )}
            <button className="btn-secondary" onClick={proximo} disabled={pendente}>
              <SkipForward size={16} /> Pular
            </button>
            <button className="btn-ghost" onClick={adiar} disabled={pendente} title="Some da fila por 3 dias">
              <Clock size={16} /> Adiar 3 dias
            </button>
            <button className="btn-ghost text-rose-600" onClick={naoContatar} disabled={pendente} title="Pediu para não ser contatado">
              <Ban size={16} /> Não contatar
            </button>
          </div>
          {canal === "instagram" && (
            <p className="mt-2 text-xs text-slate-500">A mensagem vai para a área de transferência: é só colar no Direct.</p>
          )}
        </div>
      </div>

      <aside className="space-y-4 lg:col-span-2">
        <div className="card space-y-3 p-5">
          <h3 className="font-semibold">Prévia do site</h3>
          {atual.previaUrl ? (
            <>
              <a href={atual.previaUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 break-all text-sm text-brand-600 hover:underline">
                <ExternalLink size={14} className="shrink-0" /> Abrir prévia
              </a>
              <p className="text-xs text-slate-500">O link já entra na mensagem.</p>
            </>
          ) : (
            <>
              <p className="text-sm text-slate-600">
                {semSite ? "Essa empresa não tem site: uma prévia pronta aumenta muito a chance de resposta." : "Mostre como o site novo poderia ficar."}
              </p>
              <button className="btn-secondary" onClick={criarPrevia} disabled={pendente}>
                {pendente ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />} Criar prévia e incluir na mensagem
              </button>
            </>
          )}
        </div>

        <div className="card space-y-2 p-5 text-sm">
          <h3 className="font-semibold">Sobre o lead</h3>
          <p className="text-slate-600">{semSite ? "Sem site próprio." : `Site: ${l.site}`}</p>
          {l.diagnostico?.problemas?.slice(0, 3).map((p) => (
            <p key={p} className="flex gap-1.5 text-slate-600">
              <XCircle size={14} className="mt-0.5 shrink-0 text-rose-500" /> {p}
            </p>
          ))}
          {l.notas && <p className="rounded-lg bg-amber-50 p-2 text-amber-900">{l.notas}</p>}
          <Link href={`/leads/${id}`} target="_blank" className="inline-flex items-center gap-1 pt-1 text-brand-600 hover:underline">
            Abrir ficha completa <ExternalLink size={12} />
          </Link>
        </div>
      </aside>
    </div>
  );
}
