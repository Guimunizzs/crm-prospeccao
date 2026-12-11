-- =====================================================================
-- Prévia do site do lead: link público com conteúdo gerado + contador de visitas
-- =====================================================================

alter table public.leads
  add column if not exists previa          jsonb,
  add column if not exists previa_token    text unique,
  add column if not exists previa_criada_em timestamptz,
  add column if not exists previa_vistas   integer not null default 0,
  add column if not exists previa_vista_em timestamptz;

-- Leitura pública da prévia SÓ pelo token (o visitante não tem login).
-- Devolve apenas os campos necessários para montar a página e conta a visita.
create or replace function public.abrir_previa(p_token text, p_contar boolean default true)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_lead public.leads%rowtype;
  v_settings public.settings%rowtype;
begin
  if p_token is null or length(p_token) < 16 then
    return null;
  end if;

  select * into v_lead from public.leads where previa_token = p_token;
  if not found or v_lead.previa is null then
    return null;
  end if;

  select * into v_settings from public.settings where user_id = v_lead.user_id;

  if p_contar then
    update public.leads
       set previa_vistas = previa_vistas + 1,
           previa_vista_em = now()
     where id = v_lead.id;
  end if;

  return jsonb_build_object(
    'nome', v_lead.nome,
    'nicho', v_lead.nicho,
    'categoria', v_lead.categoria,
    'cidade', v_lead.cidade,
    'endereco', v_lead.endereco,
    'telefone', v_lead.telefone,
    'whatsapp', v_lead.whatsapp,
    'instagram', v_lead.instagram,
    'nota', v_lead.nota,
    'avaliacoes', v_lead.avaliacoes,
    'maps_url', v_lead.maps_url,
    'previa', v_lead.previa,
    'autor', jsonb_build_object(
      'nome', v_settings.nome,
      'empresa', v_settings.empresa,
      'whatsapp', v_settings.whatsapp,
      'instagram', v_settings.instagram,
      'portfolio_url', v_settings.portfolio_url
    )
  );
end $$;

revoke all on function public.abrir_previa(text, boolean) from public;
grant execute on function public.abrir_previa(text, boolean) to anon, authenticated;
