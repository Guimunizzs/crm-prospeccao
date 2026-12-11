import type { StageId } from "./constants";

export type Diagnostico = {
  temSite: boolean;
  siteSocial?: boolean;
  urlFinal?: string;
  https?: boolean;
  responsivo?: boolean;
  tempoMs?: number;
  temWhatsapp?: boolean;
  temTitulo?: boolean;
  temDescricao?: boolean;
  anoCopyright?: number | null;
  instagramEncontrado?: string | null;
  emailEncontrado?: string | null;
  psiPerformance?: number | null;
  psiSeo?: number | null;
  erro?: string;
  problemas: string[];
  pontosFortes: string[];
};

export type Lead = {
  id: string;
  user_id: string;
  place_id: string | null;
  nome: string;
  nicho: string | null;
  categoria: string | null;
  endereco: string | null;
  cidade: string | null;
  telefone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  email: string | null;
  site: string | null;
  nota: number | null;
  avaliacoes: number | null;
  maps_url: string | null;
  stage: StageId;
  score: number | null;
  diagnostico: Diagnostico | null;
  diagnosticado_em: string | null;
  valor: number | null;
  proxima_acao: string | null;
  followups: number;
  nao_contatar: boolean;
  motivo_perda: string | null;
  notas: string | null;
  fechado_em: string | null;
  previa: PreviaConteudo | null;
  previa_token: string | null;
  previa_criada_em: string | null;
  previa_vistas: number;
  previa_vista_em: string | null;
  created_at: string;
  updated_at: string;
};

export type Activity = {
  id: string;
  lead_id: string;
  tipo: string;
  canal: string | null;
  conteudo: string | null;
  created_at: string;
};

export type Settings = {
  user_id: string;
  nome: string | null;
  empresa: string | null;
  cidade_base: string | null;
  whatsapp: string | null;
  instagram: string | null;
  portfolio_url: string | null;
  oferta: string | null;
  preco_base: number | null;
  tom: string | null;
};

export type PlaceResult = {
  place_id: string;
  nome: string;
  endereco: string | null;
  telefone: string | null;
  telefoneInternacional: string | null;
  site: string | null;
  nota: number | null;
  avaliacoes: number | null;
  maps_url: string | null;
  categoria: string | null;
  cidade: string;
  nicho: string;
  scorePrevio: number | null;
  jaImportado?: boolean;
};

export type TemaPrevia = "saude" | "juridico" | "construcao" | "geral";

export type PreviaConteudo = {
  tema: TemaPrevia;
  titulo: string;
  subtitulo: string;
  sobre: string;
  servicos: { titulo: string; descricao: string }[];
  diferenciais: string[];
  cta: string;
};

/** O que a página pública da prévia recebe (função abrir_previa no banco). */
export type PreviaPublica = {
  nome: string;
  nicho: string | null;
  categoria: string | null;
  cidade: string | null;
  endereco: string | null;
  telefone: string | null;
  whatsapp: string | null;
  instagram: string | null;
  nota: number | null;
  avaliacoes: number | null;
  maps_url: string | null;
  previa: PreviaConteudo;
  autor: {
    nome: string | null;
    empresa: string | null;
    whatsapp: string | null;
    instagram: string | null;
    portfolio_url: string | null;
  };
};
