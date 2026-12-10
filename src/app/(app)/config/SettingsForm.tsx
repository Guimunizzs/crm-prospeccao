"use client";

import { useState, useTransition } from "react";
import { Check, Loader2 } from "lucide-react";
import type { Settings } from "@/lib/types";
import { salvarSettingsAction } from "./actions";

export function SettingsForm({ settings: s }: { settings: Settings | null }) {
  const [pendente, start] = useTransition();
  const [status, setStatus] = useState<string | null>(null);

  return (
    <form
      action={(fd) =>
        start(async () => {
          const r = await salvarSettingsAction(fd);
          setStatus(r.erro ?? "Salvo!");
        })
      }
      className="card grid gap-4 p-5 sm:grid-cols-2"
    >
      <div>
        <label className="label">Seu nome</label>
        <input name="nome" className="input" defaultValue={s?.nome ?? ""} />
      </div>
      <div>
        <label className="label">Nome da sua empresa/marca</label>
        <input name="empresa" className="input" defaultValue={s?.empresa ?? ""} />
      </div>
      <div>
        <label className="label">Cidade base</label>
        <input name="cidade_base" className="input" defaultValue={s?.cidade_base ?? "Cerquilho, SP"} />
      </div>
      <div>
        <label className="label">Seu WhatsApp</label>
        <input name="whatsapp" className="input" defaultValue={s?.whatsapp ?? ""} />
      </div>
      <div>
        <label className="label">Seu Instagram</label>
        <input name="instagram" className="input" defaultValue={s?.instagram ?? ""} />
      </div>
      <div>
        <label className="label">Link do portfólio</label>
        <input name="portfolio_url" className="input" defaultValue={s?.portfolio_url ?? ""} placeholder="https://..." />
      </div>
      <div className="sm:col-span-2">
        <label className="label">Sua oferta (o que está incluso, prazo, diferenciais)</label>
        <textarea
          name="oferta"
          rows={3}
          className="input"
          defaultValue={s?.oferta ?? ""}
          placeholder="Ex.: Site profissional com domínio, botão de WhatsApp, Google Meu Negócio otimizado, entrega em 7 dias."
        />
      </div>
      <div>
        <label className="label">Preço base (R$)</label>
        <input name="preco_base" className="input" inputMode="decimal" defaultValue={s?.preco_base ?? ""} />
      </div>
      <div>
        <label className="label">Tom das mensagens</label>
        <select name="tom" className="input" defaultValue={s?.tom ?? "próximo e profissional"}>
          <option>próximo e profissional</option>
          <option>bem informal, de vizinho</option>
          <option>formal e objetivo</option>
        </select>
      </div>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button className="btn-primary" disabled={pendente}>
          {pendente ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Salvar
        </button>
        {status && <span className="text-sm text-slate-600">{status}</span>}
      </div>
    </form>
  );
}
