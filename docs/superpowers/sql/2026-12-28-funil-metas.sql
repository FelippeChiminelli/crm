-- Funil comercial, entrega 3: meta de vendas do mês. Aplicar antes de publicar o front.
begin;

create table if not exists public.funil_metas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  mes date not null check (extract(day from mes) = 1),
  profile_id uuid references public.profiles(uuid) on delete cascade, -- nulo = meta da loja
  vendas integer not null check (vendas between 1 and 10000),
  taxas jsonb not null default '{}' check (jsonb_typeof(taxas) = 'object'), -- só as alteradas pelo gestor
  updated_at timestamptz not null default now(),
  unique nulls not distinct (empresa_id, mes, profile_id)
);

alter table public.funil_metas enable row level security;
revoke all on public.funil_metas from anon, authenticated;
grant select, insert, update, delete on public.funil_metas to authenticated;

-- Admin e quem tem permissão de Analytics veem as metas da empresa; os demais, só a própria
drop policy if exists funil_metas_select on public.funil_metas;
create policy funil_metas_select on public.funil_metas for select to authenticated
  using (
    empresa_id = (select p.empresa_id from public.profiles p where p.uuid = auth.uid())
    and (profile_id = auth.uid() or public.has_analytics_permission(auth.uid()))
  );

-- Só admin grava, e só para a loja ou para alguém da própria empresa
drop policy if exists funil_metas_insert on public.funil_metas;
create policy funil_metas_insert on public.funil_metas for insert to authenticated
  with check (
    public.is_admin_company(empresa_id)
    and (profile_id is null or exists (
      select 1 from public.profiles p where p.uuid = profile_id and p.empresa_id = funil_metas.empresa_id
    ))
  );

drop policy if exists funil_metas_update on public.funil_metas;
create policy funil_metas_update on public.funil_metas for update to authenticated
  using (public.is_admin_company(empresa_id))
  with check (
    public.is_admin_company(empresa_id)
    and (profile_id is null or exists (
      select 1 from public.profiles p where p.uuid = profile_id and p.empresa_id = funil_metas.empresa_id
    ))
  );

drop policy if exists funil_metas_delete on public.funil_metas;
create policy funil_metas_delete on public.funil_metas for delete to authenticated
  using (public.is_admin_company(empresa_id));

commit;

notify pgrst, 'reload schema';
