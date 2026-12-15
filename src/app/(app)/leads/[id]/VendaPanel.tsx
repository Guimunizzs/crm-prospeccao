"use client";

import { useState, useTransition } from "react";
import { Check, Loader2, Plus, Trash2 } from "lucide-react";
import type { Pagamento } from "@/lib/types";
import { brl, dataBR, diaDe, hojeISO } from "@/lib/utils";
import { excluirPagamentoAction, registrarPagamentoAction, salvarVendaAction } from "../actions";

export const TIPO_PAGAMENTO: Record<string, string> = {
  entrada: "Entrada",
  site: "Parcela do site",
  mensalidade: "Mensalidade",
  outro: "Outro",
};

export function VendaPanel({
  leadId,
  valorFechado,
  mensalidade,
  fechadoEm,
  pagamentos,
}: {
  leadId: string;
  valorFechado: number | null;
  mensalidade: number | null;
  fechadoEm: string | null;
  pagamentos: Pagamento[];
}) {
  const [valor, setValor] = useState(valorFechado != null ? String(valorFechado).replace(".", ",") : "");
  const [mensal, setMensal] = useState(mensalidade != null ? String(mensalidade).replace(".", ",") : "");
  const [data, setData] = useState(fechadoEm ? diaDe(fechadoEm) : hojeISO());
  const [salvo, setSalvo] = useState(false);

  const [pValor, setPValor] = useState("");
  const [pData, setPData] = useState(hojeISO());
  const [pTipo, setPTipo] = useState("site");
  const [pDesc, setPDesc] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();

  const recebidoSite = pagamentos.filter((p) => p.tipo !== "mensalidade").reduce((s, p) => s + Number(p.valor), 0);
  const recebidoMensal = pagamentos.filter((p) => p.tipo === "mensalidade").reduce((s, p) => s + Number(p.valor), 0);
  const saldo = Math.max(0, (valorFechado ?? 0) - recebidoSite);

  function salvarVenda() {
    setErro(null);
    start(async () => {
      const r = await salvarVendaAction(leadId, { valor, mensalidade: mensal, data });
      if (r.erro) setErro(r.erro);
      else {
        setSalvo(true);
        setTimeout(() => setSalvo(false), 1500);
      }
    });
  }

  function registrar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    start(async () => {
      const r = await registrarPagamentoAction(leadId, { valor: pValor, data: pData, tipo: pTipo, descricao: pDesc });
      if (r.erro) setErro(r.erro);
      else {
        setPValor("");
        setPDesc("");
      }
    });
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="rounded-lg bg-slate-50 p-3">
          <div className="text-xs text-slate-500">Valor do site</div>
          <div className="mt-1 font-semibold">{brl(valorFechado)}</div>
        </div>
        <div className="rounded-lg bg-emerald-50 p-3">
          <div className="text-xs text-emerald-700">Recebido</div>
          <div className="mt-1 font-semibold text-emerald-800">{brl(recebidoSite)}</div>
        </div>
        <div className={`rounded-lg p-3 ${saldo > 0 ? "bg-amber-50" : "bg-slate-50"}`}>
          <div className={`text-xs ${saldo > 0 ? "text-amber-700" : "text-slate-500"}`}>A receber</div>
          <div className={`mt-1 font-semibold ${saldo > 0 ? "text-amber-800" : ""}`}>{brl(saldo)}</div>
        </div>
      </div>
      {(mensalidade ?? 0) > 0 && (
        <p className="text-xs text-slate-500">
          Mensalidade de {brl(mensalidade)}: {brl(recebidoMensal)} recebidos até agora.
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="label">Valor do site (R$)</label>
          <input className="input" inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} />
        </div>
        <div>
          <label className="label">Mensalidade (R$/mês)</label>
          <input className="input" inputMode="decimal" placeholder="Sem mensalidade" value={mensal} onChange={(e) => setMensal(e.target.value)} />
        </div>
        <div>
          <label className="label">Fechado em</label>
          <input type="date" className="input" value={data} onChange={(e) => setData(e.target.value)} />
        </div>
        <div className="sm:col-span-3">
          <button className="btn-secondary" onClick={salvarVenda} disabled={pendente}>
            {salvo ? <Check size={16} /> : null} {salvo ? "Salvo" : "Salvar dados da venda"}
          </button>
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium">Pagamentos recebidos</p>
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {pagamentos.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <div>
                <span className="font-medium">{brl(Number(p.valor))}</span>
                <span className="text-slate-500">
                  {" "}
                  · {TIPO_PAGAMENTO[p.tipo] ?? p.tipo} · {dataBR(p.data)}
                  {p.descricao && p.descricao !== TIPO_PAGAMENTO[p.tipo] ? ` · ${p.descricao}` : ""}
                </span>
              </div>
              <button
                className="btn-ghost p-1.5 text-slate-400 hover:text-rose-600"
                title="Excluir pagamento"
                disabled={pendente}
                onClick={() => start(async () => void (await excluirPagamentoAction(p.id, leadId)))}
              >
                <Trash2 size={14} />
              </button>
            </li>
          ))}
          {!pagamentos.length && <li className="px-3 py-3 text-sm text-slate-500">Nenhum pagamento registrado.</li>}
        </ul>
      </div>

      <form onSubmit={registrar} className="grid gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-end">
        <div>
          <label className="label">Valor recebido (R$)</label>
          <input className="input" inputMode="decimal" placeholder="750,00" value={pValor} onChange={(e) => setPValor(e.target.value)} required />
        </div>
        <div>
          <label className="label">Data</label>
          <input type="date" className="input" value={pData} onChange={(e) => setPData(e.target.value)} />
        </div>
        <div>
          <label className="label">Tipo</label>
          <select className="input" value={pTipo} onChange={(e) => setPTipo(e.target.value)}>
            {Object.entries(TIPO_PAGAMENTO).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>
        <button className="btn-primary" disabled={pendente}>
          {pendente ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />} Registrar
        </button>
        <input className="input sm:col-span-4" placeholder="Observação (opcional): Pix, 2ª parcela..." value={pDesc} onChange={(e) => setPDesc(e.target.value)} />
      </form>
      {erro && <p className="text-sm text-rose-600">{erro}</p>}
    </div>
  );
}
