import type { MessageKind } from "./constants";

/** Qual mensagem faz sentido agora, pelo histórico do lead. */
export function tipoSugerido(lead: { stage: string; followups: number }): MessageKind {
  if (lead.stage === "proposta") return "pos_proposta";
  if (lead.followups <= 0) return "primeiro";
  if (lead.followups === 1) return "followup1";
  if (lead.followups === 2) return "followup2";
  return "ultimo";
}
