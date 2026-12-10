"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Activity, Loader2, XCircle, CheckCircle2 } from "lucide-react";
import type { Diagnostico } from "@/lib/types";
import { dataHoraBR } from "@/lib/utils";
import { ScoreBadge } from "@/components/ScoreBadge";

export function DiagnosePanel({
  leadId,
  diagnostico,
  score,
  quando,
}: {
  leadId: string;
  diagnostico: Diagnostico | null;
  score: number | null;
  quando: string | null;
}) {
  const router = useRouter();
  const [rodando, setRodando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function rodar() {
    setRodando(true);
    setErro(null);
    try {
      const res = await fetch("/api/diagnose", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, pageSpeed: true }),
      });
      const data = await res.json();
      if (!res.ok) setErro(data.error ?? "Erro no diagnóstico.");
      router.refresh();
    } catch {
      setErro("Falha de conexão.");
    } finally {
      setRodando(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm">
          <span className="text-slate-600">Oportunidade:</span>
          <ScoreBadge score={score} className="text-sm" />
          {quando && <span className="text-xs text-slate-400">em {dataHoraBR(quando)}</span>}
        </div>
        <button className="btn-secondary" onClick={rodar} disabled={rodando}>
          {rodando ? <Loader2 size={16} className="animate-spin" /> : <Activity size={16} />}
          {rodando ? "Analisando (até 1 min)..." : diagnostico ? "Diagnosticar de novo" : "Diagnosticar site"}
        </button>
      </div>
      {erro && <p className="text-sm text-rose-600">{erro}</p>}
      {diagnostico ? (
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-medium text-slate-500">Problemas (argumentos de venda)</p>
            <ul className="space-y-1.5 text-sm">
              {diagnostico.problemas.map((p) => (
                <li key={p} className="flex gap-1.5">
                  <XCircle size={15} className="mt-0.5 shrink-0 text-rose-500" /> {p}
                </li>
              ))}
              {diagnostico.problemas.length === 0 && <li className="text-slate-500">Nenhum problema grave encontrado.</li>}
            </ul>
          </div>
          <div>
            <p className="mb-1 text-xs font-medium text-slate-500">Pontos fortes</p>
            <ul className="space-y-1.5 text-sm">
              {diagnostico.pontosFortes.map((p) => (
                <li key={p} className="flex gap-1.5">
                  <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-emerald-500" /> {p}
                </li>
              ))}
              {diagnostico.pontosFortes.length === 0 && <li className="text-slate-500">—</li>}
            </ul>
            {(diagnostico.psiPerformance != null || diagnostico.psiSeo != null) && (
              <p className="mt-2 text-xs text-slate-500">
                PageSpeed (celular): velocidade {diagnostico.psiPerformance ?? "—"}/100 · SEO {diagnostico.psiSeo ?? "—"}/100
              </p>
            )}
          </div>
        </div>
      ) : (
        <p className="text-sm text-slate-500">Ainda não diagnosticado. O diagnóstico verifica HTTPS, celular, velocidade, WhatsApp e SEO.</p>
      )}
    </div>
  );
}
