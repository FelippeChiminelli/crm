-- Verificação da entrega 1. Não grava nada: termina em ROLLBACK.
-- Nenhuma automação é chamada: o pg_net só envia após COMMIT.
begin;
do $$
declare
  v_empresa uuid; v_tipo uuid; v_autor uuid; v_regra uuid; v_task uuid; v_etapa uuid; v_outra uuid; v_n int;
begin
  select count(*) into v_n from empresas e
   where (select count(*) from task_types t where t.empresa_id = e.id and t.sistema = 'visita') <> 1;
  assert v_n = 0, 'toda empresa deve ter exatamente um tipo de visita';

  select a.empresa_id, a.id into v_empresa, v_regra from automations a
   where a.event_type = 'task_due_date_reached'
     and exists (select 1 from profiles p where p.empresa_id = a.empresa_id and p.is_admin) limit 1;
  assert v_empresa is not null, 'nenhuma empresa com automação de vencimento para testar';
  select id into v_tipo from task_types where empresa_id = v_empresa and sistema = 'visita';
  select uuid into v_autor from profiles where empresa_id = v_empresa and is_admin limit 1;

  insert into tasks (title, empresa_id, created_by, task_type_id, status, priority, due_date, completed_at, visita_resultado)
  values ('teste visita', v_empresa, v_autor, v_tipo, 'concluida', 'media', current_date, now(), 'veio')
  returning id into v_task;
  assert exists (select 1 from automation_task_fired_log where task_id = v_task and rule_id = v_regra),
    'visita retroativa deveria nascer marcada como disparada';

  -- Cliente veio antes da data agendada: o lembrete futuro não pode sair
  insert into tasks (title, empresa_id, created_by, assigned_to, task_type_id, status, priority, due_date)
  values ('teste visita futura', v_empresa, v_autor, v_autor, v_tipo, 'pendente', 'media', current_date + 5)
  returning id into v_task;
  update tasks set status = 'concluida', visita_resultado = 'veio', due_date = current_date where id = v_task;
  assert exists (select 1 from automation_task_fired_log where task_id = v_task and rule_id = v_regra),
    'visita antecipada deveria ser marcada como disparada';

  begin
    update tasks set visita_resultado = 'talvez' where id = v_task;
    raise exception 'aceitou resultado inválido';
  exception when check_violation then null;
  end;

  -- RLS: admin marca etapa da própria empresa e não marca a de outra
  select s.id into v_etapa from stages s join pipelines p on p.id = s.pipeline_id where p.empresa_id = v_empresa limit 1;
  select s.id into v_outra from stages s join pipelines p on p.id = s.pipeline_id where p.empresa_id <> v_empresa limit 1;
  delete from funil_marcacoes_etapa where stage_id = v_etapa;
  perform set_config('request.jwt.claims', json_build_object('sub', v_autor, 'role', 'authenticated')::text, true);
  set local role authenticated;
  insert into funil_marcacoes_etapa (empresa_id, stage_id, marcacao) values (v_empresa, v_etapa, 'simulacao');
  begin
    insert into funil_marcacoes_etapa (empresa_id, stage_id, marcacao) values (v_empresa, v_outra, 'simulacao');
    raise exception 'aceitou etapa de outra empresa';
  exception when insufficient_privilege then null;
  end;
  reset role;
  raise notice 'OK: todas as verificações passaram';
end $$;
rollback;
