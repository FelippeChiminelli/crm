-- Funil comercial, entrega 1: marcações por etapa e registro de visita.
-- Aplicar no SQL Editor do Supabase ANTES de publicar o front.
begin;

-- 1. Tipo de tarefa "visita" identificado sem depender do nome ---------------
alter table public.task_types add column if not exists sistema text;
alter table public.task_types drop constraint if exists task_types_sistema_check;
alter table public.task_types add constraint task_types_sistema_check check (sistema in ('visita'));

-- O mais antigo de cada empresa: é o que removeDuplicateTaskTypes() preserva
update public.task_types t
   set sistema = 'visita'
  from (
    select distinct on (empresa_id) id
      from public.task_types
     where empresa_id is not null and lower(trim(name)) = 'visita cliente'
     order by empresa_id, created_at, id
  ) antigo
 where t.id = antigo.id
   and not exists (
     select 1 from public.task_types x where x.empresa_id = t.empresa_id and x.sistema = 'visita'
   );

create unique index if not exists task_types_sistema_unico
  on public.task_types (empresa_id, sistema) where sistema is not null;

insert into public.task_types (name, icon, color, empresa_id, active, sistema)
select 'Visita Cliente', '', '#14B8A6', e.id, true, 'visita'
  from public.empresas e
 where not exists (
   select 1 from public.task_types t where t.empresa_id = e.id and t.sistema = 'visita'
 );

-- Empresas novas: os tipos padrão são criados pelo front, só com o nome
create or replace function public.marcar_tipo_visita()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.sistema is null
     and lower(trim(new.name)) = 'visita cliente'
     and not exists (
       select 1 from public.task_types t where t.empresa_id = new.empresa_id and t.sistema = 'visita'
     ) then
    new.sistema := 'visita';
  end if;
  return new;
end;
$$;
revoke all on function public.marcar_tipo_visita() from public, anon, authenticated;

drop trigger if exists trg_marcar_tipo_visita on public.task_types;
create trigger trg_marcar_tipo_visita before insert on public.task_types
  for each row execute function public.marcar_tipo_visita();

-- 2. Resultado da visita ------------------------------------------------------
alter table public.tasks add column if not exists visita_resultado text;
alter table public.tasks drop constraint if exists tasks_visita_resultado_check;
alter table public.tasks add constraint tasks_visita_resultado_check
  check (visita_resultado in ('veio', 'nao_veio'));

-- 3. Visita registrada depois de acontecer não pode disparar automações -------
-- 3a. "Tarefa criada" (WhatsApp, webhook): mesmo gatilho de hoje, com um filtro
drop trigger if exists on_task_created on public.tasks;
create trigger on_task_created after insert on public.tasks
  for each row
  when (new.visita_resultado is distinct from 'veio')
  execute function public.trigger_handle_task_automation();

-- 3b. "Vencimento da tarefa": nasce marcada como já disparada para cada regra
create or replace function public.visita_retroativa_sem_automacao()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.automation_task_fired_log (rule_id, task_id, empresa_id)
  select a.id, new.id, new.empresa_id
    from public.automations a
   where a.empresa_id = new.empresa_id
     and a.event_type = 'task_due_date_reached'
  on conflict (rule_id, task_id) do nothing;
  return null;
end;
$$;
revoke all on function public.visita_retroativa_sem_automacao() from public, anon, authenticated;

drop trigger if exists trg_visita_retroativa on public.tasks;
create trigger trg_visita_retroativa after insert on public.tasks
  for each row
  when (new.visita_resultado = 'veio')
  execute function public.visita_retroativa_sem_automacao();

-- Visita futura em que o cliente veio antes: a data muda para o dia real, e isso
-- não pode soltar o lembrete que estava programado
drop trigger if exists trg_visita_antecipada on public.tasks;
create trigger trg_visita_antecipada after update on public.tasks
  for each row
  when (new.visita_resultado = 'veio'
        and old.visita_resultado is distinct from 'veio'
        and old.due_date is distinct from new.due_date)
  execute function public.visita_retroativa_sem_automacao();

-- 4. Marcações do funil por etapa ---------------------------------------------
create table if not exists public.funil_marcacoes_etapa (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  stage_id uuid not null references public.stages(id) on delete cascade,
  marcacao text not null check (marcacao in ('simulacao', 'visita_agendada', 'visita_realizada')),
  created_at timestamptz not null default now(),
  unique (stage_id, marcacao)
);
create index if not exists funil_marcacoes_etapa_empresa_idx
  on public.funil_marcacoes_etapa (empresa_id, marcacao);

alter table public.funil_marcacoes_etapa enable row level security;
revoke all on public.funil_marcacoes_etapa from anon, authenticated;
grant select, insert, delete on public.funil_marcacoes_etapa to authenticated;

drop policy if exists funil_marcacoes_select on public.funil_marcacoes_etapa;
create policy funil_marcacoes_select on public.funil_marcacoes_etapa for select to authenticated
  using (empresa_id = (select p.empresa_id from public.profiles p where p.uuid = auth.uid()));

drop policy if exists funil_marcacoes_insert on public.funil_marcacoes_etapa;
create policy funil_marcacoes_insert on public.funil_marcacoes_etapa for insert to authenticated
  with check (
    public.is_admin_company(empresa_id)
    and exists (
      select 1
        from public.stages s
        join public.pipelines pl on pl.id = s.pipeline_id
       where s.id = stage_id
         and pl.empresa_id = funil_marcacoes_etapa.empresa_id
    )
  );

drop policy if exists funil_marcacoes_delete on public.funil_marcacoes_etapa;
create policy funil_marcacoes_delete on public.funil_marcacoes_etapa for delete to authenticated
  using (public.is_admin_company(empresa_id));

commit;

notify pgrst, 'reload schema';
