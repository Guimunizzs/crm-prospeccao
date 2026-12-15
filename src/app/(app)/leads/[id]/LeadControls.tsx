"use client";

import { useState, useTransition } from "react";
import { Loader2, Check, Trash2 } from "lucide-react";
import { STAGES, type StageId } from "@/lib/constants";
import type { Lead } from "@/lib/types";
import { FecharVendaDialog } from "@/components/FecharVendaDialog";
import { adicionarAtividadeAction, excluirLeadAction, moverEtapaAction, salvarLeadAction } from "../actions";

export function StageSelect({ id, nome, stage, valorProposta }: { id: string; nome: string; stage: StageId; valorProposta: number | null }) {
  const [valor, setValor] = useState(stage);
  const [fechando, setFechando] = useState(false);
  const [pendente, start] = useTransition();
  return (
    <div className="flex items-center gap-2">
      <select
        className="input w-auto font-medium"
        value={valor}
        onChange={(e) => {
          const s = e.target.value as StageId;
          if (s === "fechado") {
            setFechando(true); // pede o valor antes
            return;
          }
          setValor(s);
          start(async () => {
            await moverEtapaAction(id, s);
          });
        }}
      >
        {STAGES.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
      {pendente && <Loader2 size={16} className="animate-spin text-slate-400" />}
      {fechando && (
        <FecharVendaDialog
          lead={{ id, nome, valorProposta }}
          onCancelar={() => setFechando(false)}
          onFechado={() => {
            setFechando(false);
            setValor("fechado");
          }}
        />
      )}
    </div>
  );
}

export function LeadForm({ lead }: { lead: Lead }) {
  const [salvo, setSalvo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();

  return (
    <form
      action={(fd) =>
        start(async () => {
          const r = await salvarLeadAction(lead.id, fd);
          if (r.erro) setErro(r.erro);
          else {
            setErro(null);
            setSalvo(true);
            setTimeout(() => setSalvo(false), 2000);
          }
        })
      }
      className="grid gap-3 sm:grid-cols-2"
    >
      <div className="sm:col-span-2">
        <label className="label">Nome</label>
        <input name="nome" className="input" defaultValue={lead.nome} />
      </div>
      <div>
        <label className="label">Nicho</label>
        <input name="nicho" className="input" defaultValue={lead.nicho ?? ""} />
      </div>
      <div>
        <label className="label">Telefone</label>
        <input name="telefone" className="input" defaultValue={lead.telefone ?? ""} />
      </div>
      <div>
        <label className="label">WhatsApp</label>
        <input name="whatsapp" className="input" defaultValue={lead.whatsapp ?? ""} placeholder="5515999999999" />
      </div>
      <div>
        <label className="label">Instagram</label>
        <input name="instagram" className="input" defaultValue={lead.instagram ?? ""} placeholder="@perfil" />
      </div>
      <div>
        <label className="label">E-mail</label>
        <input name="email" className="input" defaultValue={lead.email ?? ""} />
      </div>
      <div>
        <label className="label">Site</label>
        <input name="site" className="input" defaultValue={lead.site ?? ""} />
      </div>
      <div>
        <label className="label">Valor da proposta (R$)</label>
        <input name="valor" className="input" inputMode="decimal" defaultValue={lead.valor ?? ""} />
      </div>
      <div>
        <label className="label">Próxima ação</label>
        <input name="proxima_acao" type="date" className="input" defaultValue={lead.proxima_acao ?? ""} />
      </div>
      <div className="sm:col-span-2">
        <label className="label">Anotações (a IA usa isso nas mensagens)</label>
        <textarea name="notas" rows={3} className="input" defaultValue={lead.notas ?? ""} />
      </div>
      {lead.stage === "perdido" && (
        <div className="sm:col-span-2">
          <label className="label">Motivo da perda</label>
          <input name="motivo_perda" className="input" defaultValue={lead.motivo_perda ?? ""} />
        </div>
      )}
      <label className="flex items-center gap-2 text-sm text-slate-600 sm:col-span-2">
        <input type="checkbox" name="nao_contatar" defaultChecked={lead.nao_contatar} />
        Pediu para não ser contatado (bloqueia envios)
      </label>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn-primary" disabled={pendente}>
          {pendente ? <Loader2 size={16} className="animate-spin" /> : salvo ? <Check size={16} /> : null}
          {salvo ? "Salvo" : "Salvar"}
        </button>
        {erro && <span className="text-sm text-rose-600">{erro}</span>}
      </div>
    </form>
  );
}

export function AddActivity({ id }: { id: string }) {
  const [tipo, setTipo] = useState("resposta");
  const [texto, setTexto] = useState("");
  const [pendente, start] = useTransition();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await adicionarAtividadeAction(id, tipo, texto);
          if (!r.erro) setTexto("");
        });
      }}
      className="space-y-2"
    >
      <div className="flex gap-2">
        <select className="input w-auto" value={tipo} onChange={(e) => setTipo(e.target.value)}>
          <option value="resposta">Respondeu</option>
          <option value="ligacao">Ligação</option>
          <option value="reuniao">Reunião</option>
          <option value="proposta">Proposta enviada</option>
          <option value="nota">Nota</option>
        </select>
        <input className="input" placeholder="O que aconteceu?" value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button className="btn-secondary" disabled={pendente || !texto.trim()}>
          {pendente ? <Loader2 size={16} className="animate-spin" /> : "Registrar"}
        </button>
      </div>
    </form>
  );
}

export function DeleteLead({ id }: { id: string }) {
  const [confirmar, setConfirmar] = useState(false);
  const [pendente, start] = useTransition();
  if (!confirmar)
    return (
      <button className="btn-ghost text-rose-600" onClick={() => setConfirmar(true)}>
        <Trash2 size={16} /> Excluir lead
      </button>
    );
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-slate-600">Excluir de vez?</span>
      <button className="btn bg-rose-600 text-white hover:bg-rose-700" disabled={pendente} onClick={() => start(() => excluirLeadAction(id))}>
        Sim, excluir
      </button>
      <button className="btn-ghost" onClick={() => setConfirmar(false)}>
        Cancelar
      </button>
    </div>
  );
}
