-- =====================================================================
-- Faturamento: valor fechado e mensalidade no lead + pagamentos recebidos
-- =====================================================================

alter table public.leads
  add column if not exists valor_fechado numeric,
  add column if not exists mensalidade   numeric;

create table if not exists public.pagamentos (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users on delete cascade,
  lead_id     uuid not null references public.leads on delete cascade,
  valor       numeric not null check (valor > 0),
  data        date not null default current_date,
  tipo        text not null default 'site' check (tipo in ('entrada','site','mensalidade','outro')),
  descricao   text,
  created_at  timestamptz not null default now()
);

create index if not exists pagamentos_user_data_idx on public.pagamentos (user_id, data desc);
create index if not exists pagamentos_lead_idx on public.pagamentos (lead_id, data desc);

alter table public.pagamentos enable row level security;

drop policy if exists "pagamentos_own" on public.pagamentos;
create policy "pagamentos_own" on public.pagamentos
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
