import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import type { Lead, Settings } from "./types";
import type { MessageKind } from "./constants";

const KIND_DESC: Record<MessageKind, string> = {
  primeiro:
    "Primeira abordagem. A pessoa não te conhece. Apresente-se em 1 frase, cite UMA observação concreta sobre a empresa (diagnóstico), ofereça algo de valor sem compromisso (ex.: uma prévia gratuita de como ficaria o site) e termine com uma pergunta simples de sim/não.",
  followup1:
    "Follow-up 1, dois dias depois, sem resposta. Bem curto (2-3 linhas), leve, retome a oferta da prévia gratuita. Sem cobrar resposta.",
  followup2:
    "Follow-up 2, cerca de 5 dias depois. Traga um ângulo novo: um dado ou benefício concreto para o nicho (ex.: pacientes/clientes pesquisam no Google antes de ligar). Curto.",
  ultimo:
    "Último contato, educado. Diga que não vai mais insistir, deixe a porta aberta e o seu contato. Curtíssimo.",
  pos_proposta:
    "A proposta já foi enviada. Pergunte se ficou alguma dúvida, ofereça uma ligação rápida de 10 min e reforce um benefício principal. Curto.",
};

function contexto(lead: Lead, s: Settings | null, previaUrl?: string | null) {
  const d = lead.diagnostico;
  const linhas = [
    `Empresa: ${lead.nome}`,
    `Nicho: ${lead.nicho ?? lead.categoria ?? "—"}`,
    `Cidade: ${lead.cidade ?? "—"}`,
    lead.nota != null ? `Avaliação no Google: ${lead.nota} estrelas (${lead.avaliacoes ?? 0} avaliações)` : null,
    lead.site ? `Site atual: ${lead.site}` : "Não tem site próprio.",
    d?.problemas?.length ? `Problemas encontrados no diagnóstico:\n- ${d.problemas.join("\n- ")}` : null,
    d?.pontosFortes?.length ? `Pontos fortes: ${d.pontosFortes.join("; ")}` : null,
    lead.notas ? `Minhas anotações: ${lead.notas}` : null,
    previaUrl
      ? `Já montei uma PRÉVIA do site deles, neste link: ${previaUrl}\nInclua esse link na mensagem (em linha própria), apresentando como "uma prévia de como poderia ficar o site de vocês", sem compromisso.`
      : null,
  ];
  const eu = [
    `Meu nome: ${s?.nome ?? "(não informado)"}`,
    s?.empresa ? `Minha empresa: ${s.empresa}` : null,
    `Minha cidade: ${s?.cidade_base ?? "Cerquilho, SP"}`,
    s?.oferta ? `O que eu ofereço: ${s.oferta}` : "Ofereço criação de sites profissionais para empresas locais.",
    s?.portfolio_url ? `Portfólio: ${s.portfolio_url}` : null,
    `Tom desejado: ${s?.tom ?? "próximo e profissional"}`,
  ];
  return { lead: linhas.filter(Boolean).join("\n"), eu: eu.filter(Boolean).join("\n") };
}

export async function gerarMensagemIA(
  lead: Lead,
  settings: Settings | null,
  tipo: MessageKind,
  canal: "whatsapp" | "instagram" | "email",
  previaUrl?: string | null,
): Promise<string> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return mensagemModelo(lead, settings, tipo, previaUrl);

  const client = new Anthropic({ apiKey });
  const { lead: ctxLead, eu } = contexto(lead, settings, previaUrl);

  const res = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
    max_tokens: 700,
    system: `Você escreve mensagens de prospecção em português do Brasil para um profissional que cria sites para empresas da região.
Regras:
- Soe como uma pessoa real da cidade, nunca como robô ou anúncio. Nada de "Prezado", nada de emojis em excesso (no máximo 1).
- ${canal === "whatsapp" ? "WhatsApp: até 5 linhas curtas." : canal === "instagram" ? "Direct do Instagram: até 4 linhas curtas, informal." : "E-mail: assunto na primeira linha ('Assunto: ...'), corpo até 6 linhas."}
- Use o nome da empresa. Cite no máximo UM problema concreto, com tato (sem criticar o site atual de forma ofensiva).
- Não invente números, prêmios ou clientes que não foram informados.
- Se for primeira abordagem, inclua no final uma frase curta dando a opção de a pessoa dizer que não tem interesse (respeito/LGPD).
- Para profissionais de saúde e advogados, não prometa resultados (ex.: "mais pacientes garantidos").
- Responda APENAS com o texto da mensagem, pronto para enviar.`,
    messages: [
      {
        role: "user",
        content: `SOBRE MIM:\n${eu}\n\nSOBRE O LEAD:\n${ctxLead}\n\nTIPO DE MENSAGEM: ${KIND_DESC[tipo]}\nCANAL: ${canal}`,
      },
    ],
  });

  const texto = res.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();
  if (texto && previaUrl && !texto.includes(previaUrl)) return `${texto}\n\n${previaUrl}`;
  return texto || mensagemModelo(lead, settings, tipo, previaUrl);
}

/** Modelos prontos — usados quando não há chave da API do Claude. */
export function mensagemModelo(lead: Lead, s: Settings | null, tipo: MessageKind, previaUrl?: string | null): string {
  const nome = s?.nome ?? "[seu nome]";
  const cidade = (s?.cidade_base ?? "Cerquilho").split(",")[0];
  const problema = lead.diagnostico?.problemas?.[0];
  const gancho = !lead.site
    ? `vi que a ${lead.nome} tem ótimas avaliações no Google${lead.nota ? ` (${lead.nota} ⭐)` : ""}, mas ainda não tem um site próprio`
    : problema
      ? `dei uma olhada no site de vocês e percebi um ponto: ${problema.charAt(0).toLowerCase() + problema.slice(1)}`
      : `dei uma olhada no site da ${lead.nome} e tive umas ideias para deixá-lo mais moderno`;

  switch (tipo) {
    case "primeiro":
      return previaUrl
        ? `Oi, tudo bem? Aqui é ${nome}, faço sites para empresas aqui de ${cidade}.\n\n${gancho.charAt(0).toUpperCase() + gancho.slice(1)}. Montei uma prévia de como poderia ficar o site de vocês, sem compromisso:\n${previaUrl}\n\nO que acha? Se não fizer sentido agora, é só me avisar que não envio mais mensagens.`
        : `Oi, tudo bem? Aqui é ${nome}, faço sites para empresas aqui de ${cidade}.\n\n${gancho.charAt(0).toUpperCase() + gancho.slice(1)}.\n\nPosso montar uma prévia gratuita de como ficaria a página de vocês, sem compromisso? Se não fizer sentido agora, é só me avisar que não envio mais mensagens.`;
    case "followup1":
      return previaUrl
        ? `Oi! Conseguiu dar uma olhada na prévia do site da ${lead.nome}? ${previaUrl}\nSe quiser, ajusto cores e textos do jeito de vocês.`
        : `Oi! Passando só para saber se você viu minha mensagem sobre a prévia gratuita do site da ${lead.nome}. Posso preparar?`;
    case "followup2":
      return `Oi, tudo certo? Hoje a maioria das pessoas pesquisa no Google antes de escolher ${lead.nicho ? `um(a) ${lead.nicho.toLowerCase()}` : "uma empresa"}. Um site simples, rápido e com botão de WhatsApp ajuda a ${lead.nome} a ser encontrada e passar mais confiança. Quer que eu te mostre um exemplo?`;
    case "ultimo":
      return `Oi! Não quero incomodar, então essa é minha última mensagem. Se em algum momento quiserem um site para a ${lead.nome}, é só me chamar aqui. Sucesso! — ${nome}`;
    case "pos_proposta":
      return `Oi! Conseguiu ver a proposta do site da ${lead.nome}? Se ficou alguma dúvida, posso te ligar rapidinho, 10 minutos. Qual o melhor horário?`;
  }
}
