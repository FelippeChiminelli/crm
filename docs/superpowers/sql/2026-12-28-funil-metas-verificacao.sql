-- Verificação da meta. Não grava nada: termina em ROLLBACK.
begin;
do $$
declare
  v_empresa uuid; v_admin uuid; v_vend uuid; v_outra uuid; v_admin_outra uuid; v_n int;
begin
  select p.empresa_id, p.uuid into v_empresa, v_vend from profiles p
   where not has_analytics_permission(p.uuid)
     and exists (select 1 from profiles a where a.empresa_id = p.empresa_id and a.is_admin) limit 1;
  select uuid into v_admin from profiles where empresa_id = v_empresa and is_admin limit 1;
  select empresa_id, uuid into v_outra, v_admin_outra from profiles where is_admin and empresa_id <> v_empresa limit 1;
  assert v_admin is not null and v_admin_outra is not null, 'sem usuários para testar';

  set local role authenticated;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  insert into funil_metas (empresa_id, mes, vendas) values (v_empresa, '2030-01-01', 30);
  insert into funil_metas (empresa_id, mes, vendas) values (v_empresa, '2030-01-01', 40)
    on conflict (empresa_id, mes, profile_id) do update set vendas = excluded.vendas;
  insert into funil_metas (empresa_id, mes, profile_id, vendas) values (v_empresa, '2030-01-01', v_vend, 5);
  select count(*) into v_n from funil_metas where mes = '2030-01-01';
  assert v_n = 2, 'salvar de novo deveria atualizar a meta da loja';
  assert (select vendas from funil_metas where mes = '2030-01-01' and profile_id is null) = 40, 'meta não atualizou';

  begin
    insert into funil_metas (empresa_id, mes, vendas) values (v_outra, '2030-01-01', 1);
    raise exception 'admin gravou meta em outra empresa';
  exception when insufficient_privilege then null;
  end;
  begin
    insert into funil_metas (empresa_id, mes, profile_id, vendas) values (v_empresa, '2030-01-01', v_admin_outra, 1);
    raise exception 'aceitou pessoa de outra empresa';
  exception when insufficient_privilege then null;
  end;

  perform set_config('request.jwt.claims', json_build_object('sub', v_vend, 'role', 'authenticated')::text, true);
  select count(*) into v_n from funil_metas where mes = '2030-01-01';
  assert v_n = 1, 'vendedor deveria ver só a própria meta';
  update funil_metas set vendas = 1 where mes = '2030-01-01';
  get diagnostics v_n = row_count;
  assert v_n = 0, 'vendedor alterou meta';

  perform set_config('request.jwt.claims', json_build_object('sub', v_admin_outra, 'role', 'authenticated')::text, true);
  select count(*) into v_n from funil_metas where mes = '2030-01-01';
  assert v_n = 0, 'meta vazou para outra empresa';
  reset role;
  raise notice 'OK: todas as verificações passaram';
end $$;
rollback;
