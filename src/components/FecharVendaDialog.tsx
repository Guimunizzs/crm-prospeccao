"use client";

import { useState, useTransition } from "react";
import { Loader2, PartyPopper, X } from "lucide-react";
import { hojeISO } from "@/lib/utils";
import { fecharVendaAction } from "@/app/(app)/leads/actions";

export type LeadParaFechar = { id: string; nome: string; valorProposta: number | null };

export function FecharVendaDialog({
  lead,
  onCancelar,
  onFechado,
}: {
  lead: LeadParaFechar;
  onCancelar: () => void;
  onFechado: () => void;
}) {
  const [valor, setValor] = useState(lead.valorProposta ? String(lead.valorProposta).replace(".", ",") : "");
  const [mensalidade, setMensalidade] = useState("");
  const [data, setData] = useState(hojeISO());
  const [entrada, setEntrada] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();

  function confirmar(e: React.FormEvent) {
    e.preventDefault();
    setErro(null);
    start(async () => {
      const r = await fecharVendaAction(lead.id, { valor, mensalidade, data, entrada });
      if (r.erro) setErro(r.erro);
      else onFechado();
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      onMouseDown={(e) => e.target === e.currentTarget && !pendente && onCancelar()}
    >
      <form onSubmit={confirmar} className="card w-full max-w-md space-y-4 p-5 shadow-xl" role="dialog" aria-modal="true">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <PartyPopper size={18} className="text-emerald-600" /> Venda fechada!
            </h2>
            <p className="text-sm text-slate-500">{lead.nome}</p>
          </div>
          <button type="button" className="btn-ghost p-1.5" onClick={onCancelar} disabled={pendente} aria-label="Cancelar">
            <X size={16} />
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label" htmlFor="fv-valor">Valor do site (R$) *</label>
            <input id="fv-valor" className="input" inputMode="decimal" placeholder="1.500,00" value={valor} onChange={(e) => setValor(e.target.value)} autoFocus required />
          </div>
          <div>
            <label className="label" htmlFor="fv-mensal">Mensalidade (R$/mês)</label>
            <input id="fv-mensal" className="input" inputMode="decimal" placeholder="Opcional" value={mensalidade} onChange={(e) => setMensalidade(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="fv-data">Data do fechamento</label>
            <input id="fv-data" type="date" className="input" value={data} onChange={(e) => setData(e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className="label" htmlFor="fv-entrada">Já recebeu alguma entrada? (R$)</label>
            <input id="fv-entrada" className="input" inputMode="decimal" placeholder="Opcional, ex.: 750,00" value={entrada} onChange={(e) => setEntrada(e.target.value)} />
          </div>
        </div>

        {erro && <p className="text-sm text-rose-600">{erro}</p>}

        <div className="flex justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={onCancelar} disabled={pendente}>
            Cancelar
          </button>
          <button className="btn bg-emerald-600 text-white hover:bg-emerald-700" disabled={pendente}>
            {pendente && <Loader2 size={16} className="animate-spin" />} Confirmar venda
          </button>
        </div>
      </form>
    </div>
  );
}
