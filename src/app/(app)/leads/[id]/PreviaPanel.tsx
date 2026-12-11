"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Wand2, Loader2, Copy, ExternalLink, Eye, Check } from "lucide-react";
import { dataHoraBR } from "@/lib/utils";
import { gerarPreviaAction } from "../actions";

export function PreviaPanel({
  leadId,
  url,
  vistas,
  vistaEm,
}: {
  leadId: string;
  url: string | null;
  vistas: number;
  vistaEm: string | null;
}) {
  const router = useRouter();
  const [link, setLink] = useState(url);
  const [erro, setErro] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);
  const [pendente, start] = useTransition();

  function gerar() {
    setErro(null);
    start(async () => {
      const r = await gerarPreviaAction(leadId);
      if (r.erro) setErro(r.erro);
      else {
        setLink(r.url ?? null);
        router.refresh();
      }
    });
  }

  async function copiar() {
    if (!link) return;
    await navigator.clipboard.writeText(link).catch(() => {});
    setCopiado(true);
    setTimeout(() => setCopiado(false), 1500);
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        Para mostrar na reunião: uma página de demonstração com o nome, as avaliações e o WhatsApp da empresa, marcada
        como prévia sua. Abra no celular ou no notebook durante a conversa. Ela não é enviada nas mensagens.
      </p>
      {link && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 p-2">
          <code className="min-w-0 flex-1 truncate px-1 text-xs text-slate-700">{link}</code>
          <button className="btn-secondary px-2.5 py-1.5" onClick={copiar} title="Copiar link">
            {copiado ? <Check size={14} /> : <Copy size={14} />}
          </button>
          <a className="btn-secondary px-2.5 py-1.5" href={link} target="_blank" rel="noreferrer" title="Abrir prévia">
            <ExternalLink size={14} />
          </a>
        </div>
      )}
      {link && (
        <p className="flex items-center gap-1.5 text-xs text-slate-500">
          <Eye size={12} />
          {vistas > 0
            ? `Aberta ${vistas} vez(es) por outra pessoa. Última: ${dataHoraBR(vistaEm!)}`
            : "Suas visitas (logado) não contam. Se você passar o link depois da reunião, aqui aparece quando abrirem."}
        </p>
      )}
      {erro && <p className="text-sm text-rose-600">{erro}</p>}
      <button className="btn-primary" onClick={gerar} disabled={pendente}>
        {pendente ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}
        {pendente ? "Criando prévia..." : link ? "Gerar textos de novo" : "Criar prévia do site"}
      </button>
    </div>
  );
}
