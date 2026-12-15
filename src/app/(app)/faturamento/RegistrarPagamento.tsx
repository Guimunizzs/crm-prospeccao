"use client";

import { useState, useTransition } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { hojeISO } from "@/lib/utils";
import { registrarPagamentoAction } from "../leads/actions";

const TIPOS = [
  ["site", "Parcela do site"],
  ["entrada", "Entrada"],
  ["mensalidade", "Mensalidade"],
  ["outro", "Outro"],
] as const;

export function RegistrarPagamento({ clientes }: { clientes: { id: string; nome: string }[] }) {
  const [aberto, setAberto] = useState(false);
  const [cliente, setCliente] = useState("");
  const [valor, setValor] = useState("");
  const [data, setData] = useState(hojeISO());
  const [tipo, setTipo] = useState("site");
  const [descricao, setDescricao] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, start] = useTransition();

  function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!cliente) return setErro("Escolha o cliente.");
    setErro(null);
    start(async () => {
      const r = await registrarPagamentoAction(cliente, { valor, data, tipo, descricao });
      if (r.erro) setErro(r.erro);
      else {
        setAberto(false);
        setValor("");
        setDescricao("");
      }
    });
  }

  return (
    <>
      <button className="btn-primary" onClick={() => setAberto(true)} disabled={!clientes.length} title={clientes.length ? "" : "Feche uma venda primeiro"}>
        <Plus size={16} /> Registrar pagamento
      </button>
      {aberto && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4" onMouseDown={(e) => e.target === e.currentTarget && !pendente && setAberto(false)}>
          <form onSubmit={salvar} className="card w-full max-w-md space-y-4 p-5 shadow-xl" role="dialog" aria-modal="true">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Registrar pagamento</h2>
              <button type="button" className="btn-ghost p-1.5" onClick={() => setAberto(false)} aria-label="Fechar">
                <X size={16} />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="label">Cliente</label>
                <select className="input" value={cliente} onChange={(e) => setCliente(e.target.value)} required>
                  <option value="">Escolha...</option>
                  {clientes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Valor recebido (R$)</label>
                <input className="input" inputMode="decimal" placeholder="750,00" value={valor} onChange={(e) => setValor(e.target.value)} required />
              </div>
              <div>
                <label className="label">Data</label>
                <input type="date" className="input" value={data} onChange={(e) => setData(e.target.value)} />
              </div>
              <div>
                <label className="label">Tipo</label>
                <select className="input" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                  {TIPOS.map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Observação</label>
                <input className="input" placeholder="Pix, 2ª parcela..." value={descricao} onChange={(e) => setDescricao(e.target.value)} />
              </div>
            </div>
            {erro && <p className="text-sm text-rose-600">{erro}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" className="btn-ghost" onClick={() => setAberto(false)} disabled={pendente}>
                Cancelar
              </button>
              <button className="btn-primary" disabled={pendente}>
                {pendente && <Loader2 size={16} className="animate-spin" />} Salvar
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
