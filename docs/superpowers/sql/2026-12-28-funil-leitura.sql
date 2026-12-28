-- Funil comercial, entrega 2: conversas por mês (pré-cálculo) e leitura do funil.
-- Requer 2026-12-28-funil-coleta.sql. Aplicar no SQL Editor ANTES de publicar o front.
begin;

-- 1. Conversas em que o cliente falou em cada mês -----------------------------
create table if not exists public.funil_conversas_mes (
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  primary key (conversation_id, mes)
);
create index if not exists funil_conversas_mes_empresa_idx on public.funil_conversas_mes (empresa_id, mes);

-- Controle da carga inicial: as conversas estão completas de "desde" em diante
create table if not exists public.funil_conversas_carga (
  unica boolean primary key default true check (unica),
  desde date not null,
  alvo date not null
);

-- Só as funções abaixo acessam estas tabelas
alter table public.funil_conversas_mes enable row level security;
alter table public.funil_conversas_carga enable row level security;
revoke all on public.funil_conversas_mes, public.funil_conversas_carga from public, anon, authenticated;

create or replace function public.funil_registrar_conversas(p_de timestamptz, p_ate timestamptz)
returns void language sql security definer set search_path = public as $$
  insert into funil_conversas_mes (conversation_id, empresa_id, mes)
  select distinct c.id, c.empresa_id, date_trunc('month', m."timestamp" at time zone 'America/Sao_Paulo')::date
    from chat_messages m
    join chat_conversations c on c.id = m.conversation_id
   where m."timestamp" >= p_de
     and m."timestamp" < p_ate
     and m.direction = 'outbound' -- mensagem do cliente
  on conflict do nothing;
$$;

-- Carga inicial em lotes de 2 dias, do mais novo para o mais antigo. Remove o próprio agendamento no fim.
create or replace function public.funil_carga_conversas()
returns void language plpgsql security definer set search_path = public as $$
declare
  v_agora timestamp := now() at time zone 'America/Sao_Paulo';
  v_desde date;
  v_alvo date;
  v_novo date;
begin
  select desde, alvo into v_desde, v_alvo from funil_conversas_carga for update;
  if v_desde is null or v_desde <= v_alvo then
    perform cron.unschedule('funil-carga-conversas');
    return;
  end if;
  -- Meses anteriores ficam para fora do horário comercial (8h às 19h)
  if v_desde <= date_trunc('month', v_agora)::date and extract(hour from v_agora) between 8 and 18 then
    return;
  end if;
  v_novo := greatest(v_desde - 2, v_alvo);
  perform funil_registrar_conversas(
    v_novo::timestamp at time zone 'America/Sao_Paulo',
    v_desde::timestamp at time zone 'America/Sao_Paulo'
  );
  update funil_conversas_carga set desde = v_novo;
end;
$$;

revoke all on function public.funil_registrar_conversas(timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.funil_carga_conversas() from public, anon, authenticated;

insert into public.funil_conversas_carga (desde, alvo)
values (
  (now() at time zone 'America/Sao_Paulo')::date + 1,
  (date_trunc('month', now() at time zone 'America/Sao_Paulo') - interval '5 months')::date
)
on conflict (unica) do nothing;

select cron.schedule('funil-conversas', '*/10 * * * *',
  $$select public.funil_registrar_conversas(now() - interval '30 minutes', now() + interval '1 minute')$$);
-- 3h em Brasília: cobre mensagens que chegaram com atraso
select cron.schedule('funil-conversas-atrasadas', '0 6 * * *',
  $$select public.funil_registrar_conversas(now() - interval '3 days', now())$$);
select cron.schedule('funil-carga-conversas', '* * * * *', $$select public.funil_carga_conversas()$$);

-- 2. Leitura do funil de um mês -------------------------------------------------
-- Security definer porque o vendedor não enxerga simulações feitas por colegas para
-- leads dele. Empresa e perfil saem sempre de auth.uid(), nunca de parâmetro.
create or replace function public.funil_comercial(p_mes date, p_vendedor uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_empresa uuid;
  v_ve_loja boolean;
  v_vendedor uuid;
  v_mes date := date_trunc('month', p_mes)::date;
  v_prox date := (date_trunc('month', p_mes) + interval '1 month')::date;
  v_ini timestamptz;
  v_fim timestamptz;
  v_volumes jsonb;
begin
  if p_mes is null then
    raise exception 'Informe o mês';
  end if;
  select empresa_id into v_empresa from profiles where uuid = auth.uid();
  if v_empresa is null then
    raise exception 'Usuário sem empresa' using errcode = '42501';
  end if;

  v_ve_loja := has_analytics_permission(auth.uid()); -- inclui admin
  v_vendedor := case when v_ve_loja then p_vendedor else auth.uid() end;
  v_ini := v_mes::timestamp at time zone 'America/Sao_Paulo';
  v_fim := v_prox::timestamp at time zone 'America/Sao_Paulo';

  with visitas_tarefa as (
    -- due_date é gravado como meia-noite UTC do dia escolhido
    select t.lead_id, t.status = 'concluida' and t.visita_resultado is distinct from 'nao_veio' as realizada
      from tasks t
      join task_types tt on tt.id = t.task_type_id and tt.sistema = 'visita'
     where t.empresa_id = v_empresa
       and t.lead_id is not null
       and coalesce((t.due_date at time zone 'UTC')::date, (t.completed_at at time zone 'America/Sao_Paulo')::date) >= v_mes
       and coalesce((t.due_date at time zone 'UTC')::date, (t.completed_at at time zone 'America/Sao_Paulo')::date) < v_prox
  ),
  entradas as (
    select h.lead_id, f.marcacao
      from funil_marcacoes_etapa f
      join lead_pipeline_history h on h.stage_id = f.stage_id
     where f.empresa_id = v_empresa
       and h.empresa_id = v_empresa
       and h.change_type in ('created', 'stage_changed', 'both_changed')
       and h.stage_id is distinct from h.previous_stage_id
       and h.changed_at >= v_ini and h.changed_at < v_fim
  ),
  -- lead_id e responsável atual, por etapa
  eventos as (
    select l.id as lead_id, l.responsible_uuid as responsavel, 'leads' as etapa from leads l
     where l.empresa_id = v_empresa and l.created_at >= v_ini and l.created_at < v_fim
    union all
    select l.id, l.responsible_uuid, 'vendas' from leads l
     where l.empresa_id = v_empresa and l.status = 'venda_confirmada' and l.sold_at >= v_ini and l.sold_at < v_fim
    union all
    select l.id, l.responsible_uuid, o.etapa
      from (
        select c.lead_id, 'conversas' as etapa
          from funil_conversas_mes f
          join chat_conversations c on c.id = f.conversation_id
         where f.empresa_id = v_empresa and f.mes = v_mes and c.lead_id is not null
        union all
        -- Só conta quando algum banco respondeu, aprovando ou reprovando
        select s.lead_id, 'simulacoes' from fi_simulacoes s
         where s.empresa_id = v_empresa and s.status = 'concluida' and s.created_at >= v_ini and s.created_at < v_fim
        union all
        select e.lead_id, 'simulacoes' from entradas e where e.marcacao = 'simulacao'
        union all
        select v.lead_id, 'visitas' from visitas_tarefa v where v.realizada
        union all
        select e.lead_id, 'visitas' from entradas e where e.marcacao = 'visita_realizada'
        union all
        -- Agendadas incluem as realizadas, para o comparecimento não passar de 100%
        select v.lead_id, 'visitas_agendadas' from visitas_tarefa v
        union all
        select e.lead_id, 'visitas_agendadas' from entradas e where e.marcacao in ('visita_agendada', 'visita_realizada')
      ) o
      join leads l on l.id = o.lead_id and l.empresa_id = v_empresa
  ),
  contagem as (
    select etapa, count(distinct lead_id) as total
      from eventos
     where v_vendedor is null or responsavel = v_vendedor
     group by etapa
  )
  select jsonb_build_object(
           'leads', 0, 'conversas', 0, 'simulacoes', 0, 'visitas_agendadas', 0, 'visitas', 0, 'vendas', 0
         ) || coalesce(jsonb_object_agg(etapa, total), '{}'::jsonb)
    into v_volumes
    from contagem;

  return jsonb_build_object(
    'mes', v_mes,
    've_loja', v_ve_loja,
    'volumes', v_volumes,
    'conversas_prontas', coalesce((select v_mes >= desde from funil_conversas_carga), false),
    'simulacoes_configuradas',
      coalesce((select modulo_fi from empresas where id = v_empresa), false)
      or exists (select 1 from funil_marcacoes_etapa where empresa_id = v_empresa and marcacao = 'simulacao'),
    'visitas_configuradas',
      exists (select 1 from funil_marcacoes_etapa where empresa_id = v_empresa and marcacao = 'visita_realizada')
      or exists (
        select 1 from tasks t join task_types tt on tt.id = t.task_type_id and tt.sistema = 'visita'
         where t.empresa_id = v_empresa
           and t.due_date >= v_mes::timestamp at time zone 'UTC'
           and t.due_date < v_prox::timestamp at time zone 'UTC'
      ),
    'vendedores', case when v_ve_loja then (
      select coalesce(jsonb_agg(jsonb_build_object('id', uuid, 'nome', full_name) order by full_name), '[]'::jsonb)
        from profiles where empresa_id = v_empresa
    ) else '[]'::jsonb end
  );
end;
$$;
revoke all on function public.funil_comercial(date, uuid) from public, anon;
grant execute on function public.funil_comercial(date, uuid) to authenticated;

commit;

notify pgrst, 'reload schema';
