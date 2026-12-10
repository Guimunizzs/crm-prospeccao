-- =====================================================================
-- CRM de Prospecção — schema do banco (Supabase / Postgres)
-- Rode este arquivo inteiro no Supabase: SQL Editor > New query > Run
-- =====================================================================


-- ---------------------------------------------------------------------
-- Configurações do usuário (seu nome, oferta, links) — usadas nas mensagens
-- ---------------------------------------------------------------------
create table if not exists public.settings (
  user_id        uuid primary key default auth.uid() references auth.users on delete cascade,
  nome           text,
  empresa        text,
  cidade_base    text default 'Cerquilho, SP',
  whatsapp       text,
  instagram      text,
  portfolio_url  text,
  oferta         text,
  preco_base     numeric,
  tom            text default 'próximo e profissional',
  updated_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Leads (empresas prospectadas)
-- ---------------------------------------------------------------------
create table if not exists public.leads (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users on delete cascade,
  place_id       text,
  nome           text not null,
  nicho          text,
  categoria      text,
  endereco       text,
  cidade         text,
  telefone       text,
  whatsapp       text,
  instagram      text,
  email          text,
  site           text,
  nota           numeric,
  avaliacoes     integer,
  maps_url       text,
  stage          text not null default 'novo'
                 check (stage in ('novo','abordado','respondeu','reuniao','proposta','fechado','perdido')),
  score          integer check (score between 0 and 10),
  diagnostico    jsonb,
  diagnosticado_em timestamptz,
  valor          numeric,
  proxima_acao   date,
  followups      integer not null default 0,
  nao_contatar   boolean not null default false,
  motivo_perda   text,
  notas          text,
  fechado_em     timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  unique (user_id, place_id)
);

create index if not exists leads_user_stage_idx on public.leads (user_id, stage);
create index if not exists leads_user_proxima_idx on public.leads (user_id, proxima_acao);

-- ---------------------------------------------------------------------
-- Histórico de atividades (mensagens enviadas, respostas, notas...)
-- ---------------------------------------------------------------------
create table if not exists public.activities (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  lead_id     uuid not null references public.leads on delete cascade,
  tipo        text not null
              check (tipo in ('mensagem','resposta','ligacao','reuniao','nota','etapa','diagnostico','proposta')),
  canal       text,
  conteudo    text,
  created_at  timestamptz not null default now()
);

create index if not exists activities_lead_idx on public.activities (lead_id, created_at desc);

-- ---------------------------------------------------------------------
-- updated_at automático
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists leads_touch on public.leads;
create trigger leads_touch before update on public.leads
  for each row execute function public.touch_updated_at();

drop trigger if exists settings_touch on public.settings;
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
-- Segurança: cada usuário só vê os próprios dados (Row Level Security)
-- ---------------------------------------------------------------------
alter table public.settings   enable row level security;
alter table public.leads      enable row level security;
alter table public.activities enable row level security;

drop policy if exists "settings_own" on public.settings;
create policy "settings_own" on public.settings
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "leads_own" on public.leads;
create policy "leads_own" on public.leads
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "activities_own" on public.activities;
create policy "activities_own" on public.activities
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create index if not exists activities_user_idx on public.activities (user_id, tipo, created_at desc);
