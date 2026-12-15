"use client";

import { useState } from "react";
import { brl, cn } from "@/lib/utils";

export type PontoMensal = { mes: string; chave: string; vendido: number; recebido: number; futuro: boolean };

// Paleta categórica validada (slots 1 e 2, modo claro)
const COR_VENDIDO = "#257de0";
const COR_RECEBIDO = "#f47230";

function teto(max: number) {
  if (max <= 0) return 1000;
  const mag = 10 ** Math.floor(Math.log10(max));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v * 4 >= max) ?? 10 * mag;
  return passo * 4;
}

function curto(v: number) {
  if (v >= 1000) return `${(v / 1000).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} mil`;
  return v.toLocaleString("pt-BR");
}

export function GraficoMensal({ dados }: { dados: PontoMensal[] }) {
  const [ativo, setAtivo] = useState<number | null>(null);
  const [tabela, setTabela] = useState(false);
  const max = teto(Math.max(...dados.map((d) => Math.max(d.vendido, d.recebido))));
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);
  const vazio = dados.every((d) => d.vendido === 0 && d.recebido === 0);

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COR_VENDIDO }} /> Vendido
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: COR_RECEBIDO }} /> Recebido
        </span>
        <button className="ml-auto text-slate-500 underline hover:text-slate-800" onClick={() => setTabela((t) => !t)}>
          {tabela ? "Ver gráfico" : "Ver tabela"}
        </button>
      </div>

      {tabela ? (
        <table className="w-full text-sm tabular-nums">
          <thead className="text-left text-xs text-slate-500">
            <tr className="border-b border-slate-100">
              <th className="py-1.5 font-medium">Mês</th>
              <th className="py-1.5 text-right font-medium">Vendido</th>
              <th className="py-1.5 text-right font-medium">Recebido</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {dados.map((d) => (
              <tr key={d.chave}>
                <td className="py-1.5">{d.mes}</td>
                <td className="py-1.5 text-right">{brl(d.vendido)}</td>
                <td className="py-1.5 text-right">{brl(d.recebido)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative mt-5 flex gap-2">
          {/* eixo y */}
          <div className="relative h-56 w-12 shrink-0 text-right text-[11px] text-slate-400 tabular-nums">
            {ticks.map((t) => (
              <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(t / max) * 100}%` }}>
                {curto(t)}
              </span>
            ))}
          </div>
          <div className="relative h-56 flex-1">
            {/* grade */}
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${(t / max) * 100}%` }} />
            ))}
            <div className="absolute inset-0 grid grid-cols-12">
              {dados.map((d, i) => (
                <div
                  key={d.chave}
                  className={cn("relative flex h-full min-w-0 items-end justify-center gap-[2px]", ativo === i && "bg-slate-50")}
                  onMouseEnter={() => setAtivo(i)}
                  onMouseLeave={() => setAtivo(null)}
                >
                  {[
                    [d.vendido, COR_VENDIDO],
                    [d.recebido, COR_RECEBIDO],
                  ].map(([v, cor], j) => (
                    <div
                      key={j}
                      className="w-1.5 rounded-t sm:w-4"
                      style={{
                        height: `${((v as number) / max) * 100}%`,
                        minHeight: (v as number) > 0 ? 2 : 0,
                        background: cor as string,
                        opacity: d.futuro ? 0.35 : 1,
                      }}
                    />
                  ))}
                  {ativo === i && (
                    <div
                      className={cn(
                        "pointer-events-none absolute bottom-full z-10 mb-1 w-40 rounded-lg border border-slate-200 bg-white p-2.5 text-xs shadow-lg",
                        i > 8 ? "right-0" : i < 3 ? "left-0" : "left-1/2 -translate-x-1/2",
                      )}
                    >
                      <div className="mb-1 font-medium text-slate-800">{d.mes}</div>
                      <div className="flex items-center justify-between gap-2 text-slate-600">
                        <span className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-sm" style={{ background: COR_VENDIDO }} /> Vendido
                        </span>
                        <span className="tabular-nums text-slate-800">{brl(d.vendido)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-slate-600">
                        <span className="flex items-center gap-1.5">
                          <span className="h-2 w-2 rounded-sm" style={{ background: COR_RECEBIDO }} /> Recebido
                        </span>
                        <span className="tabular-nums text-slate-800">{brl(d.recebido)}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
            {vazio && (
              <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
                Sem vendas nem recebimentos neste ano.
              </div>
            )}
          </div>
        </div>
      )}
      {!tabela && (
        <div className="ml-14 mt-1.5 grid grid-cols-12 text-[11px] text-slate-500">
          {dados.map((d) => (
            <span key={d.chave} className="text-center">
              <span className="sm:hidden">{d.mes[0]}</span>
              <span className="hidden sm:inline">{d.mes}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
