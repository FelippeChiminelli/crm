-- Verificação da entrega 2. Não grava nada: termina em ROLLBACK.
-- Usa janeiro de 2030, mês sem dados reais, para as contagens serem exatas.
begin;
do $$
declare
  v_empresa uuid; v_admin uuid; v_vend uuid; v_tipo uuid; v_etapa uuid; v_banco text;
  v_l1 uuid; v_l2 uuid; v_conv uuid; v_r jsonb; v_n int;
begin
  -- Empresa com admin e um vendedor sem permissão de Analytics que tenha ao menos 2 leads
  select p.empresa_id, p.uuid into v_empresa, v_vend
    from profiles p
   where not has_analytics_permission(p.uuid)
     and exists (select 1 from profiles a where a.empresa_id = p.empresa_id and a.is_admin)
     and (select count(*) from (select 1 from leads l where l.responsible_uuid = p.uuid and l.empresa_id = p.empresa_id limit 2) x) = 2
     and exists (
       select 1 from chat_conversations c join leads l on l.id = c.lead_id
        where c.empresa_id = p.empresa_id and l.empresa_id = p.empresa_id and l.responsible_uuid is distinct from p.uuid
     )
   limit 1;
  assert v_empresa is not null, 'nenhuma empresa adequada para testar';
  select uuid into v_admin from profiles where empresa_id = v_empresa and is_admin limit 1;
  select id into v_tipo from task_types where empresa_id = v_empresa and sistema = 'visita';
  select s.id into v_etapa from stages s join pipelines p on p.id = s.pipeline_id where p.empresa_id = v_empresa limit 1;
  select codigo into v_banco from fi_bancos limit 1;
  select id into v_l1 from leads where empresa_id = v_empresa and responsible_uuid = v_vend order by id limit 1;
  -- Lead de colega, com conversa
  select l.id, c.id into v_l2, v_conv from chat_conversations c join leads l on l.id = c.lead_id
   where c.empresa_id = v_empresa and l.empresa_id = v_empresa and l.responsible_uuid is distinct from v_vend limit 1;

  delete from funil_marcacoes_etapa where empresa_id = v_empresa;
  insert into funil_marcacoes_etapa (empresa_id, stage_id, marcacao) values (v_empresa, v_etapa, 'simulacao');

  -- Lead 1: F&I em dois bancos e entrada na etapa marcada, tudo no mesmo mês = 1 simulação
  insert into fi_simulacoes (empresa_id, profile_id, lead_id, banco, status, entrada, created_at) values
    (v_empresa, v_admin, v_l1, v_banco, 'concluida', '{}', '2030-01-10 12:00+00'),
    (v_empresa, v_admin, v_l1, v_banco, 'concluida', '{}', '2030-01-10 12:01+00'),
    -- Lead 2: só erro não conta. Às 2h UTC de 1º/2 ainda é janeiro em Brasília, mas é erro
    (v_empresa, v_admin, v_l2, v_banco, 'erro', '{}', '2030-02-01 02:00+00');
  insert into lead_pipeline_history (lead_id, empresa_id, stage_id, change_type, changed_at)
  values (v_l1, v_empresa, v_etapa, 'stage_changed', '2030-01-11 12:00+00');

  -- Visitas: lead 1 veio em 31/01; lead 2 não veio
  insert into tasks (title, empresa_id, created_by, lead_id, task_type_id, status, priority, due_date, completed_at, visita_resultado) values
    ('teste', v_empresa, v_admin, v_l1, v_tipo, 'concluida', 'media', '2030-01-31 00:00+00', now(), 'veio'),
    ('teste', v_empresa, v_admin, v_l2, v_tipo, 'cancelada', 'media', '2030-01-15 00:00+00', null, 'nao_veio');
  insert into funil_conversas_mes (conversation_id, empresa_id, mes) values (v_conv, v_empresa, '2030-01-01');

  -- Admin vê a loja
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  v_r := funil_comercial('2030-01-15');
  assert v_r->'volumes' = '{"leads":0,"vendas":0,"visitas":1,"conversas":1,"simulacoes":1,"visitas_agendadas":2}'::jsonb,
    'volumes da loja errados: ' || (v_r->'volumes')::text;
  assert (v_r->>'ve_loja')::boolean, 'admin deveria ver a loja';

  -- Virada do mês: 2h UTC de 1º/2 é 31/1 em Brasília
  update fi_simulacoes set status = 'concluida' where lead_id = v_l2 and created_at = '2030-02-01 02:00+00';
  assert (funil_comercial('2030-01-01')->'volumes'->>'simulacoes')::int = 2, 'virada de mês fora do fuso de Brasília';
  assert (funil_comercial('2030-02-01')->'volumes'->>'simulacoes')::int = 0, 'simulação contada no mês errado';

  -- Admin filtra por vendedor
  assert (funil_comercial('2030-01-01', v_vend)->'volumes'->>'simulacoes')::int = 1, 'filtro por vendedor errado';

  -- Vendedor só vê os próprios números, mesmo pedindo os do admin ou os da loja
  perform set_config('request.jwt.claims', json_build_object('sub', v_vend, 'role', 'authenticated')::text, true);
  v_r := funil_comercial('2030-01-01', v_admin);
  assert not (v_r->>'ve_loja')::boolean and v_r->'vendedores' = '[]'::jsonb, 'vendedor viu dados da loja';
  assert v_r->'volumes' = '{"leads":0,"vendas":0,"visitas":1,"conversas":0,"simulacoes":1,"visitas_agendadas":1}'::jsonb,
    'volumes do vendedor errados: ' || (v_r->'volumes')::text;

  -- Outra empresa não enxerga nada disso
  select uuid into v_admin from profiles where is_admin and empresa_id <> v_empresa limit 1;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  assert (funil_comercial('2030-01-01')->'volumes'->>'simulacoes')::int = 0, 'vazou dado entre empresas';

  assert not has_function_privilege('anon', 'public.funil_comercial(date, uuid)', 'execute'), 'anon não pode executar';
  assert not has_table_privilege('authenticated', 'public.funil_conversas_mes', 'select'), 'tabela interna exposta';
  select count(*) into v_n from cron.job where jobname in ('funil-conversas', 'funil-conversas-atrasadas');
  assert v_n = 2, 'agendamentos não criados';
  raise notice 'OK: todas as verificações passaram';
end $$;
rollback;
