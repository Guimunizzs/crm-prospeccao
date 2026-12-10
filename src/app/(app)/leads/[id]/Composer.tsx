"use client";

import { useState, useTransition } from "react";
import { Sparkles, Loader2, Copy, Mail, Check, MessageCircle, Camera, AlertTriangle } from "lucide-react";
import { MESSAGE_KINDS, type MessageKind } from "@/lib/constants";
import type { Lead } from "@/lib/types";
import { instagramLink, isCelular, toWhatsappNumber, whatsappLink } from "@/lib/utils";
import { gerarMensagemAction, registrarEnvioAction } from "../actions";

type Canal = "whatsapp" | "instagram" | "email";

function tipoSugerido(lead: Lead): MessageKind {
  if (lead.stage === "proposta") return "pos_proposta";
  if (lead.followups <= 0) return "primeiro";
  if (lead.followups === 1) return "followup1";
  if (lead.followups === 2) return "followup2";
  return "ultimo";
}

export function Composer({ lead, temIA }: { lead: Lead; temIA: boolean }) {
  const numero = lead.whatsapp ?? toWhatsappNumber(lead.telefone);
  const [tipo, setTipo] = useState<MessageKind>(tipoSugerido(lead));
  const [canal, setCanal] = useState<Canal>(numero ? "whatsapp" : lead.instagram ? "instagram" : "email");
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const [gerando, startGerar] = useTransition();
  const [, startEnvio] = useTransition();
  const fixo = !!numero && !isCelular(lead.whatsapp ?? lead.telefone);

  function gerar() {
    setErro(null);
    setOk(null);
    startGerar(async () => {
      const r = await gerarMensagemAction(lead.id, tipo, canal);
      if (r.erro) setErro(r.erro);
      else setTexto(r.texto ?? "");
    });
  }

  function registrar(canalUsado: string) {
    startEnvio(async () => {
      await registrarEnvioAction(lead.id, canalUsado, texto, tipo);
      setOk("Envio registrado. Próximo follow-up agendado.");
    });
  }

  function enviarWhatsapp() {
    if (!numero) return;
    window.open(whatsappLink(numero, texto), "_blank", "noopener");
    registrar("whatsapp");
  }

  async function enviarInstagram() {
    await navigator.clipboard.writeText(texto).catch(() => {});
    window.open(instagramLink(lead.instagram) ?? `https://www.instagram.com/explore/search/keyword/?q=${encodeURIComponent(lead.nome)}`, "_blank", "noopener");
    registrar("instagram");
    setOk("Mensagem copiada! Cole no Direct do Instagram. Envio registrado.");
  }

  function enviarEmail() {
    const linhas = texto.split("\n");
    const assunto = linhas[0].toLowerCase().startsWith("assunto:") ? linhas.shift()!.slice(8).trim() : `Site para ${lead.nome}`;
    window.location.href = `mailto:${lead.email ?? ""}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(linhas.join("\n").trim())}`;
    registrar("email");
  }

  if (lead.nao_contatar) {
    return (
      <div className="flex items-center gap-2 rounded-lg bg-slate-100 p-4 text-sm text-slate-600">
        <AlertTriangle size={16} /> Este lead pediu para não ser contatado. O envio está bloqueado.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-3">
        <div>
          <label className="label">Tipo</label>
          <select className="input" value={tipo} onChange={(e) => setTipo(e.target.value as MessageKind)}>
            {MESSAGE_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Canal</label>
          <select className="input" value={canal} onChange={(e) => setCanal(e.target.value as Canal)}>
            <option value="whatsapp">WhatsApp</option>
            <option value="instagram">Instagram (Direct)</option>
            <option value="email">E-mail</option>
          </select>
        </div>
        <div className="flex items-end">
          <button className="btn-primary w-full" onClick={gerar} disabled={gerando}>
            {gerando ? <Loader2 size={16} className="animate-spin" /> : <Sparkles size={16} />}
            {temIA ? "Gerar com IA" : "Gerar do modelo"}
          </button>
        </div>
      </div>

      <textarea
        className="input min-h-40 font-[inherit]"
        placeholder="Clique em gerar ou escreva a mensagem..."
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />

      {canal === "whatsapp" && fixo && (
        <p className="flex items-center gap-1.5 text-xs text-amber-700">
          <AlertTriangle size={12} /> Parece telefone fixo. Muitas empresas usam WhatsApp Business no fixo, mas pode não funcionar.
        </p>
      )}
      {erro && <p className="text-sm text-rose-600">{erro}</p>}
      {ok && (
        <p className="flex items-center gap-1.5 text-sm text-emerald-700">
          <Check size={14} /> {ok}
        </p>
      )}

      <div className="flex flex-wrap gap-2">
        {canal === "whatsapp" && (
          <button className="btn-whatsapp" onClick={enviarWhatsapp} disabled={!texto || !numero}>
            <MessageCircle size={16} /> {numero ? "Abrir no WhatsApp" : "Sem número de WhatsApp"}
          </button>
        )}
        {canal === "instagram" && (
          <button className="btn-instagram" onClick={enviarInstagram} disabled={!texto}>
            <Camera size={16} /> Copiar e abrir Instagram
          </button>
        )}
        {canal === "email" && (
          <button className="btn-primary" onClick={enviarEmail} disabled={!texto || !lead.email}>
            <Mail size={16} /> {lead.email ? "Abrir e-mail" : "Sem e-mail cadastrado"}
          </button>
        )}
        <button className="btn-secondary" onClick={() => navigator.clipboard.writeText(texto)} disabled={!texto}>
          <Copy size={16} /> Copiar
        </button>
        <button className="btn-ghost" onClick={() => registrar(canal)} disabled={!texto} title="Se você enviou por outro meio">
          Só registrar envio
        </button>
      </div>
      <p className="text-xs text-slate-400">
        Dica: envie poucas mensagens por dia e sempre personalizadas — evita bloqueio do número.
      </p>
    </div>
  );
}
