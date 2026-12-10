import { createClient } from "@/lib/supabase/server";
import type { Settings } from "@/lib/types";
import { SettingsForm } from "./SettingsForm";

export default async function ConfigPage() {
  const supabase = await createClient();
  const { data } = await supabase.from("settings").select("*").maybeSingle();

  const integracoes = [
    { nome: "Google Places (busca no Maps)", ok: !!process.env.GOOGLE_PLACES_API_KEY },
    { nome: "Claude API (mensagens com IA)", ok: !!process.env.ANTHROPIC_API_KEY },
    { nome: "PageSpeed (opcional)", ok: !!process.env.PAGESPEED_API_KEY, opcional: true },
  ];

  return (
    <div className="max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-semibold">Configurações</h1>
        <p className="text-sm text-slate-500">Esses dados entram nas mensagens de abordagem.</p>
      </header>

      <SettingsForm settings={(data as Settings) ?? null} />

      <section className="card p-5">
        <h2 className="mb-3 font-semibold">Integrações</h2>
        <ul className="space-y-2 text-sm">
          {integracoes.map((i) => (
            <li key={i.nome} className="flex items-center justify-between">
              <span>{i.nome}</span>
              <span className={`badge ${i.ok ? "bg-emerald-100 text-emerald-700" : i.opcional ? "bg-slate-100 text-slate-600" : "bg-rose-100 text-rose-700"}`}>
                {i.ok ? "Configurada" : i.opcional ? "Sem chave (usa limite gratuito)" : "Falta a chave na Vercel"}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-slate-500">As chaves ficam nas variáveis de ambiente da Vercel (Settings → Environment Variables).</p>
      </section>
    </div>
  );
}
