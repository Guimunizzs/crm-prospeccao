import "server-only";
import { randomBytes } from "node:crypto";
import Anthropic from "@anthropic-ai/sdk";
import type { Lead, PreviaConteudo, TemaPrevia } from "./types";

export function novoToken() {
  return randomBytes(18).toString("base64url"); // 24 caracteres, impossível de adivinhar
}

export function temaDoNicho(nicho: string | null | undefined): TemaPrevia {
  const n = (nicho ?? "").toLowerCase();
  if (/(dent|odont|cl[ií]nic|m[eé]dic|fisio|nutri|psic|fono|est[eé]tic|veterin|sa[uú]de|terap|pilates)/.test(n)) return "saude";
  if (/(advog|advocacia|jur[ií]d|contab|cont[aá]bil|contador)/.test(n)) return "juridico";
  if (/(arquitet|constru|engenhar|imobili|corretor|im[oó]ve|marcenar|reforma|engenheir)/.test(n)) return "construcao";
  return "geral";
}

/** Conteúdo padrão (sem IA) — genérico do nicho, sem inventar fatos sobre a empresa. */
function conteudoModelo(lead: Lead, tema: TemaPrevia): PreviaConteudo {
  const cidade = (lead.cidade ?? "sua cidade").split(",")[0];
  const base = {
    saude: {
      titulo: `Cuidado de verdade, perto de você em ${cidade}`,
      subtitulo: "Atendimento humanizado, agendamento fácil pelo WhatsApp.",
      servicos: [
        { titulo: "Consultas e avaliações", descricao: "Atendimento cuidadoso para entender o que você precisa." },
        { titulo: "Tratamentos", descricao: "Planos de tratamento explicados com clareza, do início ao fim." },
        { titulo: "Prevenção", descricao: "Acompanhamento para cuidar da sua saúde antes que vire problema." },
        { titulo: "Agendamento online", descricao: "Marque seu horário em poucos cliques, direto pelo WhatsApp." },
      ],
      diferenciais: ["Atendimento humanizado", "Fácil de agendar", "Localização acessível"],
      cta: "Agendar pelo WhatsApp",
    },
    juridico: {
      titulo: `Orientação séria e próxima em ${cidade}`,
      subtitulo: "Atendimento claro, com transparência em cada etapa.",
      servicos: [
        { titulo: "Consultoria", descricao: "Análise do seu caso e orientação sobre os melhores caminhos." },
        { titulo: "Acompanhamento", descricao: "Você sabe o que está acontecendo em cada etapa do processo." },
        { titulo: "Documentação", descricao: "Organização e revisão de documentos com atenção aos detalhes." },
        { titulo: "Atendimento online", descricao: "Tire dúvidas e envie documentos sem sair de casa." },
      ],
      diferenciais: ["Comunicação clara", "Atendimento próximo", "Sigilo e ética"],
      cta: "Falar pelo WhatsApp",
    },
    construcao: {
      titulo: `Projetos que saem do papel em ${cidade}`,
      subtitulo: "Do planejamento à entrega, com organização e qualidade.",
      servicos: [
        { titulo: "Projetos", descricao: "Planejamento pensado para o seu espaço e o seu orçamento." },
        { titulo: "Execução", descricao: "Acompanhamento da obra com organização e prazos claros." },
        { titulo: "Reformas", descricao: "Renovação de ambientes com cuidado e acabamento de qualidade." },
        { titulo: "Orçamento sem compromisso", descricao: "Conte sua ideia e receba uma proposta personalizada." },
      ],
      diferenciais: ["Organização", "Transparência no orçamento", "Atendimento na região"],
      cta: "Pedir orçamento",
    },
    geral: {
      titulo: `${lead.nome} em ${cidade}`,
      subtitulo: "Qualidade e atendimento próximo. Fale com a gente pelo WhatsApp.",
      servicos: [
        { titulo: "Atendimento", descricao: "Atendimento próximo e atencioso para cada cliente." },
        { titulo: "Qualidade", descricao: "Compromisso com um trabalho bem feito." },
        { titulo: "Praticidade", descricao: "Fale com a gente de forma rápida pelo WhatsApp." },
      ],
      diferenciais: ["Atendimento próximo", "Fácil de falar com a gente", "Na sua região"],
      cta: "Falar pelo WhatsApp",
    },
  }[tema];
  return {
    tema,
    ...base,
    sobre: `A ${lead.nome} atende ${cidade} e região${lead.nota ? `, com avaliação ${String(lead.nota).replace(".", ",")} no Google` : ""}. Aqui você conhece nosso trabalho e fala com a gente em um clique.`,
  };
}

/** Gera o conteúdo da prévia. Usa a Claude API se houver chave; senão, modelo pronto. */
export async function gerarConteudoPrevia(lead: Lead): Promise<PreviaConteudo> {
  const tema = temaDoNicho(lead.nicho ?? lead.categoria);
  const modelo = conteudoModelo(lead, tema);
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return modelo;

  try {
    const client = new Anthropic({ apiKey });
    const res = await client.messages.create({
      model: process.env.ANTHROPIC_MODEL || "claude-haiku-5-5",
      max_tokens: 1200,
      system: `Você escreve os textos de uma PRÉVIA de site (demonstração) para uma empresa local brasileira.
Regras importantes:
- Português do Brasil, textos curtos, calorosos e profissionais.
- NUNCA invente fatos sobre a empresa: nada de anos de experiência, nomes de profissionais, prêmios, preços, números de clientes, convênios, especialidades específicas ou depoimentos. Use descrições genéricas e plausíveis do nicho.
- Para saúde e advocacia, não prometa resultados (regras dos conselhos profissionais).
- Responda SOMENTE com um JSON válido neste formato:
{"titulo": "até 60 caracteres", "subtitulo": "até 110 caracteres", "sobre": "2 frases", "servicos": [{"titulo": "...", "descricao": "1 frase"}] (exatamente 4), "diferenciais": ["3 itens curtos"], "cta": "texto do botão, até 25 caracteres"}`,
      messages: [
        {
          role: "user",
          content: `Empresa: ${lead.nome}\nNicho: ${lead.nicho ?? lead.categoria ?? "—"}\nCidade: ${lead.cidade ?? "—"}${lead.nota ? `\nAvaliação no Google: ${lead.nota} (${lead.avaliacoes ?? 0} avaliações)` : ""}`,
        },
      ],
    });
    const texto = res.content.map((b) => (b.type === "text" ? b.text : "")).join("");
    const json = JSON.parse(texto.slice(texto.indexOf("{"), texto.lastIndexOf("}") + 1));
    const str = (v: unknown, fb: string, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : fb);
    const servicos = Array.isArray(json.servicos)
      ? json.servicos
          .filter((s: unknown) => s && typeof s === "object")
          .slice(0, 4)
          .map((s: { titulo?: unknown; descricao?: unknown }, i: number) => ({
            titulo: str(s.titulo, modelo.servicos[i]?.titulo ?? "Serviço", 60),
            descricao: str(s.descricao, modelo.servicos[i]?.descricao ?? "", 160),
          }))
      : [];
    const diferenciais = Array.isArray(json.diferenciais)
      ? json.diferenciais.filter((d: unknown) => typeof d === "string").slice(0, 3).map((d: string) => d.slice(0, 50))
      : [];
    return {
      tema,
      titulo: str(json.titulo, modelo.titulo, 80),
      subtitulo: str(json.subtitulo, modelo.subtitulo, 160),
      sobre: str(json.sobre, modelo.sobre, 400),
      servicos: servicos.length >= 3 ? servicos : modelo.servicos,
      diferenciais: diferenciais.length ? diferenciais : modelo.diferenciais,
      cta: str(json.cta, modelo.cta, 30),
    };
  } catch {
    return modelo;
  }
}
