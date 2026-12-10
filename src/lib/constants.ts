export const STAGES = [
  { id: "novo", label: "Novo", color: "bg-slate-100 text-slate-700" },
  { id: "abordado", label: "Abordado", color: "bg-blue-100 text-blue-700" },
  { id: "respondeu", label: "Respondeu", color: "bg-violet-100 text-violet-700" },
  { id: "reuniao", label: "Reunião", color: "bg-amber-100 text-amber-800" },
  { id: "proposta", label: "Proposta", color: "bg-orange-100 text-orange-800" },
  { id: "fechado", label: "Fechado", color: "bg-emerald-100 text-emerald-700" },
  { id: "perdido", label: "Perdido", color: "bg-rose-100 text-rose-700" },
] as const;

export type StageId = (typeof STAGES)[number]["id"];

export const STAGE_IDS = STAGES.map((s) => s.id) as StageId[];

export function stageLabel(id: string) {
  return STAGES.find((s) => s.id === id)?.label ?? id;
}

/** Nichos alinhados à skill de sites (saúde, jurídico/contábil, construção/imobiliária). */
export const NICHE_GROUPS = [
  {
    grupo: "Saúde",
    nichos: [
      "Dentista",
      "Clínica médica",
      "Fisioterapia",
      "Nutricionista",
      "Psicólogo",
      "Fonoaudiólogo",
      "Clínica de estética",
      "Clínica veterinária",
    ],
  },
  {
    grupo: "Advocacia e contabilidade",
    nichos: ["Advogado", "Escritório de advocacia", "Escritório de contabilidade"],
  },
  {
    grupo: "Construção e imobiliária",
    nichos: [
      "Arquiteto",
      "Construtora",
      "Engenharia civil",
      "Imobiliária",
      "Corretor de imóveis",
      "Marcenaria",
    ],
  },
] as const;

/** Cerquilho e cidades vizinhas — dá para adicionar outras na tela de busca. */
export const CIDADES_REGIAO = [
  "Cerquilho, SP",
  "Tietê, SP",
  "Jumirim, SP",
  "Laranjal Paulista, SP",
  "Boituva, SP",
  "Cesário Lange, SP",
  "Tatuí, SP",
  "Porto Feliz, SP",
];

export const MESSAGE_KINDS = [
  { id: "primeiro", label: "Primeira abordagem" },
  { id: "followup1", label: "Follow-up 1 (2 dias)" },
  { id: "followup2", label: "Follow-up 2 (5 dias)" },
  { id: "ultimo", label: "Último contato (10 dias)" },
  { id: "pos_proposta", label: "Depois da proposta" },
] as const;

export type MessageKind = (typeof MESSAGE_KINDS)[number]["id"];

/** Dias até o próximo follow-up depois de cada envio. */
export const FOLLOWUP_DAYS = [2, 3, 5];
