# Avaliação de veículos de troca — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Nova área de avaliação do veículo de troca: o vendedor avalia dentro do lead (dados FIPE, fotos, checklist, reparos, valor proposto) e o admin da loja aprova, aprova com outro valor ou recusa.

**Architecture:** Cinco tabelas novas no Supabase com RLS por empresa; mudanças de status só por RPCs `security definer` (que também notificam e gravam histórico do lead). Frontend React: `fipeService` (API pública Parallelum), `evaluationService` + hooks React Query, um `EvaluationModal` compartilhado, card na seção do `LeadDetailModal`, página `/avaliacoes` e aba de configuração do checklist no admin.

**Tech Stack:** React 19 + TypeScript + Vite, Tailwind, TanStack React Query v5, Supabase (Postgres, RLS, Storage, RPC), DnD Kit, Heroicons, Vitest (novo).

**Spec:** `docs/superpowers/specs/2026-11-30-avaliacao-veiculos-design.md`

## Global Constraints

- O banco é **produção** (não há migrations locais nem branch). Cada migration é salva em `supabase/migrations/` e aplicada com a ferramenta `apply_migration` do MCP Supabase **somente depois de pedir e receber o "sim" do usuário no chat** para aquela migration.
- Quem aprova: apenas `profiles.is_admin = true` da mesma empresa. Sem permissão nova.
- Status: `rascunho` | `aguardando_aprovacao` | `aprovada` | `recusada`.
- Envio exige: `fipe_valor` preenchido, `km` preenchido, `valor_proposto > 0`, ≥ 1 foto.
- Avaliação **não** integra com o estoque (`vehicles`).
- Área visível só para empresas com nicho `loja_veiculo` (mesmo gating de Estoque/Procura).
- FIPE: `https://fipe.parallelum.com.br/api/v2/cars/...`, chamada do navegador (CORS `*`, limite 500 req/dia por IP sem token).
- Valores em `numeric(12,2)`; datas de filtro no horário de Brasília como o resto do CRM.
- Textos de interface em português; nomes de tabela/coluna conforme a spec.
- Commits terminam com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

---

## File Structure

| Arquivo | Responsabilidade |
|---|---|
| `supabase/migrations/20261130120000_vehicle_evaluations_schema.sql` | Tabelas, índices, RLS, bucket + policies, trigger de proteção, seed do checklist, tipos de notificação, change_types do histórico |
| `supabase/migrations/20261130120100_vehicle_evaluations_rpcs.sql` | RPCs `criar_avaliacao`, `enviar_avaliacao`, `aprovar_avaliacao`, `recusar_avaliacao`, `duplicar_avaliacao` |
| `supabase/tests/vehicle_evaluations.sql` | Script de verificação das regras (roda em transação com rollback) |
| `src/utils/evaluationCalc.ts` (+ `.test.ts`) | Funções puras: totais, referência, % FIPE, validação de envio |
| `src/utils/imageCompression.ts` | Compressão de foto no navegador (canvas → JPEG) |
| `src/types/evaluation.ts` | Tipos da área |
| `src/services/fipeService.ts` (+ `.test.ts`) | Cliente da API FIPE + `parseFipePrice` |
| `src/services/evaluationService.ts` | CRUD, RPCs, fotos, checklist da loja |
| `src/hooks/useFipe.ts` | Queries React Query da FIPE com cache em localStorage |
| `src/hooks/useEvaluations.ts` | Queries/mutations das avaliações |
| `src/components/avaliacoes/EvaluationStatusBadge.tsx` | Selo de status |
| `src/components/avaliacoes/FipeVehicleFields.tsx` | Bloco 1 (selects FIPE + placa/km/cor/obs) |
| `src/components/avaliacoes/EvaluationPhotos.tsx` | Bloco 2 (fotos) |
| `src/components/avaliacoes/EvaluationChecklist.tsx` | Bloco 3 (checklist) |
| `src/components/avaliacoes/EvaluationRepairs.tsx` | Bloco 4 (reparos) |
| `src/components/avaliacoes/EvaluationValueSummary.tsx` | Bloco 5 (resumo de valor) |
| `src/components/avaliacoes/EvaluationFooter.tsx` | Ações por status/papel |
| `src/components/avaliacoes/EvaluationModal.tsx` | Monta os blocos, autosave |
| `src/components/leads/detail-modal/LeadEvaluationsCard.tsx` | Seção do lead |
| `src/pages/AvaliacoesPage.tsx` | Página `/avaliacoes` |
| `src/components/empresa/EvaluationChecklistTab.tsx` | Configuração do checklist |
| Modificar: `package.json`, `src/components/leads/LeadDetailModal.tsx`, `src/routes/index.tsx`, `src/components/layout/MainLayout.tsx`, `src/components/empresa/EmpresaSidebar.tsx`, `src/pages/EmpresaAdminPage.tsx`, `src/services/leadHistoryService.ts`, `src/types/index.ts`, `src/components/leads/detail-modal/LeadHistoryMetadata.tsx`, `src/components/leads/page/LeadHistorySection.tsx` |

---

### Task 1: Vitest + cálculos da avaliação

**Files:**
- Modify: `package.json` (devDependency + script)
- Create: `src/utils/evaluationCalc.ts`
- Test: `src/utils/evaluationCalc.test.ts`

**Interfaces:**
- Produces:
  - `totalReparos(reparos: { custo: number }[]): number`
  - `valorReferencia(fipeValor: number | null, reparos: { custo: number }[]): number | null`
  - `percentualFipe(valor: number | null, fipeValor: number | null): number | null` (1 casa decimal)
  - `validarEnvio(c: { fipeValor: number | null; km: number | null; valorProposto: number | null; fotos: number }): string[]` (lista vazia = pode enviar)

- [ ] **Step 1: Instalar Vitest e criar script**

Run: `npm install -D vitest`
Em `package.json`, dentro de `"scripts"`, adicionar: `"test": "vitest run"`.

- [ ] **Step 2: Escrever os testes que falham**

`src/utils/evaluationCalc.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { totalReparos, valorReferencia, percentualFipe, validarEnvio } from './evaluationCalc'

describe('totalReparos', () => {
  it('soma os custos', () => {
    expect(totalReparos([{ custo: 300 }, { custo: 150.5 }])).toBe(450.5)
  })
  it('lista vazia é zero', () => {
    expect(totalReparos([])).toBe(0)
  })
})

describe('valorReferencia', () => {
  it('FIPE menos reparos', () => {
    expect(valorReferencia(50000, [{ custo: 1200 }, { custo: 800 }])).toBe(48000)
  })
  it('sem FIPE retorna null', () => {
    expect(valorReferencia(null, [{ custo: 100 }])).toBeNull()
  })
})

describe('percentualFipe', () => {
  it('arredonda para 1 casa', () => {
    expect(percentualFipe(42000, 50000)).toBe(84)
    expect(percentualFipe(41234, 50000)).toBe(82.5)
  })
  it('null quando falta valor ou FIPE é zero', () => {
    expect(percentualFipe(null, 50000)).toBeNull()
    expect(percentualFipe(1000, null)).toBeNull()
    expect(percentualFipe(1000, 0)).toBeNull()
  })
})

describe('validarEnvio', () => {
  const ok = { fipeValor: 50000, km: 62000, valorProposto: 42000, fotos: 3 }
  it('completo não tem pendências', () => {
    expect(validarEnvio(ok)).toEqual([])
  })
  it('lista cada pendência', () => {
    expect(validarEnvio({ fipeValor: null, km: null, valorProposto: 0, fotos: 0 })).toEqual([
      'Selecione o veículo na FIPE',
      'Informe a quilometragem',
      'Informe o valor proposto',
      'Adicione pelo menos uma foto',
    ])
  })
  it('km zero é válido (carro 0 km)', () => {
    expect(validarEnvio({ ...ok, km: 0 })).toEqual([])
  })
})
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -- src/utils/evaluationCalc.test.ts`
Expected: FAIL — `Failed to resolve import "./evaluationCalc"`.

- [ ] **Step 4: Implementar**

`src/utils/evaluationCalc.ts`:
```ts
// Cálculos puros da avaliação de troca. As regras de validarEnvio espelham a RPC enviar_avaliacao.

export function totalReparos(reparos: { custo: number }[]): number {
  return Math.round(reparos.reduce((acc, r) => acc + (Number(r.custo) || 0), 0) * 100) / 100
}

export function valorReferencia(fipeValor: number | null, reparos: { custo: number }[]): number | null {
  if (fipeValor == null) return null
  return Math.round((fipeValor - totalReparos(reparos)) * 100) / 100
}

export function percentualFipe(valor: number | null, fipeValor: number | null): number | null {
  if (valor == null || !fipeValor) return null
  return Math.round((valor / fipeValor) * 1000) / 10
}

export function validarEnvio(c: {
  fipeValor: number | null
  km: number | null
  valorProposto: number | null
  fotos: number
}): string[] {
  const pendencias: string[] = []
  if (c.fipeValor == null) pendencias.push('Selecione o veículo na FIPE')
  if (c.km == null) pendencias.push('Informe a quilometragem')
  if (!c.valorProposto || c.valorProposto <= 0) pendencias.push('Informe o valor proposto')
  if (c.fotos < 1) pendencias.push('Adicione pelo menos uma foto')
  return pendencias
}
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test -- src/utils/evaluationCalc.test.ts`
Expected: PASS (4 suites, todos verdes).

- [ ] **Step 6: Commit**

```bash
git add package.json package-lock.json src/utils/evaluationCalc.ts src/utils/evaluationCalc.test.ts
git commit -m "feat(avaliacoes): vitest e cálculos da avaliação de troca"
```

---

### Task 2: Schema do banco (tabelas, RLS, storage, seed)

**Files:**
- Create: `supabase/migrations/20261130120000_vehicle_evaluations_schema.sql`
- Modify: `src/services/leadHistoryService.ts` (tipo `LeadHistoryChangeType`)
- Modify: `src/types/index.ts:~525` (union de `change_type`)
- Modify: `src/components/leads/detail-modal/LeadHistoryMetadata.tsx` (labels + categoria)
- Modify: `src/components/leads/page/LeadHistorySection.tsx` (labels)

**Interfaces:**
- Produces (banco): tabelas `vehicle_evaluations`, `vehicle_evaluation_photos`, `vehicle_evaluation_repairs`, `evaluation_checklist_items`, `vehicle_evaluation_checklist`; função `public.avaliacao_editavel(p_evaluation_id uuid, p_empresa_id uuid) returns boolean`; função `public.seed_checklist_padrao(p_empresa_id uuid)`; bucket privado `vehicle-evaluations` com caminho `{empresa_id}/{evaluation_id}/{arquivo}`; tipos de notificação `avaliacao_pendente`, `avaliacao_decidida`; change_types `evaluation_submitted`, `evaluation_approved`, `evaluation_rejected`.
- Produces (TS): `LeadHistoryChangeType` inclui os três change_types acima.

- [ ] **Step 1: Escrever a migration**

`supabase/migrations/20261130120000_vehicle_evaluations_schema.sql`:
```sql
-- Avaliação de veículos de troca: schema, RLS, storage e seed.

-- 1. Tabelas -------------------------------------------------------------

create table public.vehicle_evaluations (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  lead_id uuid not null references public.leads(id) on delete cascade,
  created_by uuid not null constraint vehicle_evaluations_created_by_fkey references public.profiles(uuid),
  status text not null default 'rascunho'
    check (status in ('rascunho','aguardando_aprovacao','aprovada','recusada')),
  fipe_marca_codigo text,
  fipe_modelo_codigo text,
  fipe_ano_codigo text,
  marca text,
  modelo text,
  ano_modelo text,
  combustivel text,
  fipe_codigo text,
  fipe_valor numeric(12,2),
  fipe_mes_referencia text,
  placa text,
  km integer check (km is null or km >= 0),
  cor text,
  observacoes text,
  valor_proposto numeric(12,2),
  valor_aprovado numeric(12,2),
  motivo_recusa text,
  enviado_em timestamptz,
  decidido_por uuid constraint vehicle_evaluations_decidido_por_fkey references public.profiles(uuid),
  decidido_em timestamptz,
  duplicada_de uuid references public.vehicle_evaluations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index vehicle_evaluations_empresa_status_idx on public.vehicle_evaluations (empresa_id, status, enviado_em);
create index vehicle_evaluations_lead_idx on public.vehicle_evaluations (lead_id);

create table public.vehicle_evaluation_photos (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  evaluation_id uuid not null references public.vehicle_evaluations(id) on delete cascade,
  file_path text not null,
  ordem integer not null default 0,
  created_at timestamptz not null default now()
);
create index vehicle_evaluation_photos_eval_idx on public.vehicle_evaluation_photos (evaluation_id);
create index vehicle_evaluation_photos_path_idx on public.vehicle_evaluation_photos (file_path);

create table public.vehicle_evaluation_repairs (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  evaluation_id uuid not null references public.vehicle_evaluations(id) on delete cascade,
  descricao text not null,
  custo numeric(12,2) not null default 0 check (custo >= 0),
  ordem integer not null default 0
);
create index vehicle_evaluation_repairs_eval_idx on public.vehicle_evaluation_repairs (evaluation_id);

create table public.evaluation_checklist_items (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  nome text not null,
  categoria text not null,
  ordem integer not null default 0,
  ativo boolean not null default true,
  created_at timestamptz not null default now()
);
create index evaluation_checklist_items_empresa_idx on public.evaluation_checklist_items (empresa_id, ordem);

create table public.vehicle_evaluation_checklist (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas(id) on delete cascade,
  evaluation_id uuid not null references public.vehicle_evaluations(id) on delete cascade,
  item_nome text not null,
  categoria text not null,
  ordem integer not null default 0,
  estado text check (estado is null or estado in ('ok','avaria','reparar')),
  observacao text
);
create index vehicle_evaluation_checklist_eval_idx on public.vehicle_evaluation_checklist (evaluation_id);

-- 2. updated_at + proteção de colunas de decisão -------------------------

create trigger vehicle_evaluations_updated_at
  before update on public.vehicle_evaluations
  for each row execute function public.update_updated_at_column();

-- Status e colunas de decisão só mudam dentro das RPCs (que ligam app.evaluation_rpc).
create or replace function public.vehicle_evaluations_protect()
returns trigger language plpgsql as $$
begin
  if coalesce(current_setting('app.evaluation_rpc', true), '') = 'on' then
    return new;
  end if;
  if new.status is distinct from old.status
     or new.valor_aprovado is distinct from old.valor_aprovado
     or new.motivo_recusa is distinct from old.motivo_recusa
     or new.enviado_em is distinct from old.enviado_em
     or new.decidido_por is distinct from old.decidido_por
     or new.decidido_em is distinct from old.decidido_em
     or new.created_by is distinct from old.created_by
     or new.empresa_id is distinct from old.empresa_id
     or new.lead_id is distinct from old.lead_id
     or new.duplicada_de is distinct from old.duplicada_de then
    raise exception 'Campo protegido da avaliação só pode ser alterado pelo fluxo de aprovação';
  end if;
  return new;
end $$;

create trigger vehicle_evaluations_protect
  before update on public.vehicle_evaluations
  for each row execute function public.vehicle_evaluations_protect();

-- 3. Helper de edição -----------------------------------------------------

-- Verdadeiro quando a avaliação é da empresa informada, está em rascunho e é do usuário logado.
create or replace function public.avaliacao_editavel(p_evaluation_id uuid, p_empresa_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.vehicle_evaluations e
    where e.id = p_evaluation_id
      and e.empresa_id = p_empresa_id
      and e.status = 'rascunho'
      and e.created_by = auth.uid()
  )
$$;

-- 4. RLS ------------------------------------------------------------------

alter table public.vehicle_evaluations enable row level security;
alter table public.vehicle_evaluation_photos enable row level security;
alter table public.vehicle_evaluation_repairs enable row level security;
alter table public.evaluation_checklist_items enable row level security;
alter table public.vehicle_evaluation_checklist enable row level security;

-- vehicle_evaluations: leitura da empresa; insert só via RPC (sem policy); update/delete do autor em rascunho.
create policy vehicle_evaluations_select on public.vehicle_evaluations for select
  using (empresa_id = (select p.empresa_id from public.profiles p where p.uuid = auth.uid()));
create policy vehicle_evaluations_update on public.vehicle_evaluations for update
  using (public.avaliacao_editavel(id, empresa_id))
  with check (public.avaliacao_editavel(id, empresa_id));
create policy vehicle_evaluations_delete on public.vehicle_evaluations for delete
  using (public.avaliacao_editavel(id, empresa_id));

-- Tabelas filhas: leitura da empresa; escrita quando a avaliação-mãe é editável.
do $$
declare t text;
begin
  foreach t in array array['vehicle_evaluation_photos','vehicle_evaluation_repairs','vehicle_evaluation_checklist'] loop
    execute format($f$
      create policy %1$s_select on public.%1$s for select
        using (empresa_id = (select p.empresa_id from public.profiles p where p.uuid = auth.uid()));
      create policy %1$s_insert on public.%1$s for insert
        with check (public.avaliacao_editavel(evaluation_id, empresa_id));
      create policy %1$s_update on public.%1$s for update
        using (public.avaliacao_editavel(evaluation_id, empresa_id))
        with check (public.avaliacao_editavel(evaluation_id, empresa_id));
      create policy %1$s_delete on public.%1$s for delete
        using (public.avaliacao_editavel(evaluation_id, empresa_id));
    $f$, t);
  end loop;
end $$;

-- Checklist da loja: leitura da empresa; escrita só admin da empresa.
create policy evaluation_checklist_items_select on public.evaluation_checklist_items for select
  using (empresa_id = (select p.empresa_id from public.profiles p where p.uuid = auth.uid()));
create policy evaluation_checklist_items_admin on public.evaluation_checklist_items for all
  using (exists (select 1 from public.profiles p where p.uuid = auth.uid() and p.is_admin and p.empresa_id = evaluation_checklist_items.empresa_id))
  with check (exists (select 1 from public.profiles p where p.uuid = auth.uid() and p.is_admin and p.empresa_id = evaluation_checklist_items.empresa_id));

-- 5. Storage --------------------------------------------------------------

insert into storage.buckets (id, name, public) values ('vehicle-evaluations', 'vehicle-evaluations', false)
on conflict (id) do nothing;

create policy vehicle_evaluations_files_select on storage.objects for select
  using (bucket_id = 'vehicle-evaluations'
    and (storage.foldername(name))[1] = (select p.empresa_id::text from public.profiles p where p.uuid = auth.uid()));
create policy vehicle_evaluations_files_insert on storage.objects for insert
  with check (bucket_id = 'vehicle-evaluations'
    and (storage.foldername(name))[1] = (select p.empresa_id::text from public.profiles p where p.uuid = auth.uid()));
create policy vehicle_evaluations_files_delete on storage.objects for delete
  using (bucket_id = 'vehicle-evaluations'
    and (storage.foldername(name))[1] = (select p.empresa_id::text from public.profiles p where p.uuid = auth.uid()));

-- 6. Checklist padrão -----------------------------------------------------

create or replace function public.seed_checklist_padrao(p_empresa_id uuid)
returns void language sql security definer set search_path = public as $$
  insert into public.evaluation_checklist_items (empresa_id, nome, categoria, ordem)
  select p_empresa_id, v.nome, v.categoria, v.ordem
  from (values
    ('Lataria','Exterior',1), ('Pintura','Exterior',2), ('Vidros','Exterior',3), ('Pneus','Exterior',4),
    ('Suspensão','Mecânica',5), ('Motor','Mecânica',6), ('Câmbio','Mecânica',7),
    ('Ar-condicionado','Mecânica',8), ('Elétrica','Mecânica',9),
    ('Interior','Interior',10),
    ('Documentação','Documentação',11), ('Chave reserva','Documentação',12),
    ('Manual','Documentação',13), ('Revisões','Documentação',14)
  ) as v(nome, categoria, ordem)
  where not exists (select 1 from public.evaluation_checklist_items i where i.empresa_id = p_empresa_id)
$$;

create or replace function public.empresas_seed_checklist()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  perform public.seed_checklist_padrao(new.id);
  return new;
end $$;

create trigger empresas_seed_checklist
  after insert on public.empresas
  for each row execute function public.empresas_seed_checklist();

select public.seed_checklist_padrao(id) from public.empresas;

-- 7. Tipos de notificação -------------------------------------------------

insert into public.notificacao_tipos (tipo, nome, descricao, ativo_padrao, editavel_usuario) values
  ('avaliacao_pendente', 'Avaliação aguardando aprovação', 'Quando um vendedor envia uma avaliação de troca para aprovação', true, true),
  ('avaliacao_decidida', 'Avaliação decidida', 'Quando sua avaliação de troca é aprovada ou recusada', true, false)
on conflict (tipo) do nothing;

-- 8. Histórico do lead ----------------------------------------------------

alter table public.lead_pipeline_history drop constraint lead_pipeline_history_change_type_check;
alter table public.lead_pipeline_history add constraint lead_pipeline_history_change_type_check
  check (change_type = any (array[
    'created','pipeline_changed','stage_changed','both_changed','marked_as_lost','reactivated',
    'marked_as_sold','sale_unmarked','responsible_changed','field_updated','task_created',
    'task_completed','task_cancelled','task_rescheduled','booking_created','booking_cancelled',
    'booking_completed','attachment_added','attachment_removed','custom_field_changed',
    'interaction_logged','evaluation_submitted','evaluation_approved','evaluation_rejected'
  ]));
```

- [ ] **Step 2: Pedir autorização e aplicar**

Mostrar ao usuário o nome da migration e o resumo (5 tabelas, RLS, bucket privado, seed do checklist em todas as empresas, 2 tipos de notificação, ampliação do check do histórico). Só com "sim" explícito: aplicar com `apply_migration` (name: `vehicle_evaluations_schema`, query: conteúdo do arquivo).

- [ ] **Step 3: Verificar no banco**

Rodar com `execute_sql`:
```sql
select
  (select count(*) from information_schema.tables where table_schema='public' and table_name in
    ('vehicle_evaluations','vehicle_evaluation_photos','vehicle_evaluation_repairs','evaluation_checklist_items','vehicle_evaluation_checklist')) as tabelas,
  (select count(distinct empresa_id) from public.evaluation_checklist_items) as empresas_com_checklist,
  (select count(*) from public.empresas) as empresas,
  (select count(*) from public.notificacao_tipos where tipo like 'avaliacao_%') as tipos_notif,
  (select public from storage.buckets where id='vehicle-evaluations') as bucket_publico;
```
Expected: `tabelas = 5`, `empresas_com_checklist = empresas`, `tipos_notif = 2`, `bucket_publico = false`.

- [ ] **Step 4: Atualizar tipos e labels do histórico no frontend**

Em `src/services/leadHistoryService.ts`, no union `LeadHistoryChangeType`, antes de `// Espelhado por trigger...`, adicionar:
```ts
  // Gravados pelas RPCs de avaliação de troca
  | 'evaluation_submitted'
  | 'evaluation_approved'
  | 'evaluation_rejected'
```
Em `src/types/index.ts`, no union de `change_type` (logo após `| 'interaction_logged'`, ~linha 525), adicionar as mesmas três linhas `| 'evaluation_submitted' | 'evaluation_approved' | 'evaluation_rejected'`.

Em `src/components/leads/detail-modal/LeadHistoryMetadata.tsx`, no mapa de labels (após `interaction_logged: '💬 Interação',`):
```ts
  evaluation_submitted: '🚗 Avaliação enviada',
  evaluation_approved: '✅ Avaliação aprovada',
  evaluation_rejected: '❌ Avaliação recusada',
```
e em `HISTORY_CATEGORIES`, antes de `interactions`:
```ts
  { id: 'evaluations', label: 'Avaliações de troca', types: ['evaluation_submitted', 'evaluation_approved', 'evaluation_rejected'] },
```
Em `src/components/leads/page/LeadHistorySection.tsx`, no mapa (após `interaction_logged`):
```ts
  evaluation_submitted: { label: 'Avaliação Enviada', icon: '🚗', color: 'text-amber-700' },
  evaluation_approved: { label: 'Avaliação Aprovada', icon: '✅', color: 'text-green-700' },
  evaluation_rejected: { label: 'Avaliação Recusada', icon: '❌', color: 'text-red-700' },
```

- [ ] **Step 5: Typecheck**

Run: `npx tsc -b`
Expected: sem erros.

- [ ] **Step 6: Commit**

```bash
git add supabase/migrations/20261130120000_vehicle_evaluations_schema.sql src/services/leadHistoryService.ts src/types/index.ts src/components/leads/detail-modal/LeadHistoryMetadata.tsx src/components/leads/page/LeadHistorySection.tsx
git commit -m "feat(avaliacoes): schema, RLS, storage e checklist padrão"
```

---

### Task 3: RPCs de fluxo + teste SQL

**Files:**
- Create: `supabase/migrations/20261130120100_vehicle_evaluations_rpcs.sql`
- Create: `supabase/tests/vehicle_evaluations.sql`

**Interfaces:**
- Consumes: tabelas e helpers da Task 2; `public.criar_notificacao(p_empresa_id uuid, p_user_id uuid, p_tipo text, p_titulo text, p_corpo text, p_url text, p_ref_id uuid)` (existente).
- Produces (RPC, todas retornam `uuid` da avaliação afetada/criada):
  - `criar_avaliacao(p_lead_id uuid) returns uuid`
  - `enviar_avaliacao(p_id uuid) returns uuid`
  - `aprovar_avaliacao(p_id uuid, p_valor numeric) returns uuid`
  - `recusar_avaliacao(p_id uuid, p_motivo text) returns uuid`
  - `duplicar_avaliacao(p_id uuid) returns uuid`

- [ ] **Step 1: Escrever o teste SQL (falha enquanto as RPCs não existem)**

`supabase/tests/vehicle_evaluations.sql` — roda inteiro dentro de `begin … rollback`, simulando usuários via `request.jwt.claims`. Usa um admin e um vendedor reais da mesma empresa e um lead dela, escolhidos no início:
```sql
begin;

-- Escolhe empresa com pelo menos 1 admin, 1 vendedor e 1 lead.
create temp table ctx on commit drop as
select e.id as empresa_id,
  (select uuid from profiles where empresa_id = e.id and is_admin limit 1) as admin_id,
  (select uuid from profiles where empresa_id = e.id and not is_admin limit 1) as vendedor_id,
  (select id from leads where empresa_id = e.id limit 1) as lead_id
from empresas e
where e.ativo
  and exists (select 1 from profiles where empresa_id = e.id and is_admin)
  and exists (select 1 from profiles where empresa_id = e.id and not is_admin)
  and exists (select 1 from leads where empresa_id = e.id)
limit 1;
grant select on ctx to authenticated;

create or replace function pg_temp.como(p_user uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', json_build_object('sub', p_user, 'role', 'authenticated')::text, true);
  execute 'set local role authenticated';
end $$;

create temp table resultado (teste text, ok boolean) on commit drop;
grant all on resultado to authenticated;

do $$
declare c record; v_id uuid; v_ok boolean;
begin
  select * into c from ctx;

  -- 1. vendedor cria rascunho com checklist copiado
  perform pg_temp.como(c.vendedor_id);
  v_id := criar_avaliacao(c.lead_id);
  insert into resultado values ('cria com checklist',
    (select count(*) > 0 from vehicle_evaluation_checklist where evaluation_id = v_id));

  -- 2. envio incompleto é rejeitado
  begin perform enviar_avaliacao(v_id); v_ok := false;
  exception when others then v_ok := true; end;
  insert into resultado values ('envio incompleto rejeitado', v_ok);

  -- preenche o mínimo
  update vehicle_evaluations set fipe_valor = 50000, km = 60000, valor_proposto = 42000 where id = v_id;
  insert into vehicle_evaluation_photos (empresa_id, evaluation_id, file_path)
    values (c.empresa_id, v_id, c.empresa_id || '/' || v_id || '/teste.jpg');

  -- 3. update direto de status é rejeitado
  begin update vehicle_evaluations set status = 'aprovada' where id = v_id; v_ok := false;
  exception when others then v_ok := true; end;
  insert into resultado values ('status direto rejeitado', v_ok);

  -- 4. envia
  perform enviar_avaliacao(v_id);
  insert into resultado values ('enviada',
    (select status = 'aguardando_aprovacao' from vehicle_evaluations where id = v_id));

  -- 5. edição após envio não afeta linhas (RLS)
  update vehicle_evaluations set km = 1 where id = v_id;
  insert into resultado values ('edição após envio bloqueada',
    (select km = 60000 from vehicle_evaluations where id = v_id));

  -- 6. vendedor não aprova
  begin perform aprovar_avaliacao(v_id, 40000); v_ok := false;
  exception when others then v_ok := true; end;
  insert into resultado values ('vendedor não aprova', v_ok);

  -- 7. admin aprova com outro valor
  execute 'reset role';
  perform pg_temp.como(c.admin_id);
  perform aprovar_avaliacao(v_id, 40000);
  insert into resultado values ('admin aprova com outro valor',
    (select status = 'aprovada' and valor_aprovado = 40000 and decidido_por = c.admin_id
       from vehicle_evaluations where id = v_id));

  -- 8. segunda decisão falha
  begin perform recusar_avaliacao(v_id, 'teste'); v_ok := false;
  exception when others then v_ok := true; end;
  insert into resultado values ('segunda decisão rejeitada', v_ok);

  -- 9. notificação ao vendedor e histórico do lead
  execute 'reset role';
  insert into resultado values ('vendedor notificado',
    exists (select 1 from notificacoes where ref_id = v_id and user_id = c.vendedor_id and tipo = 'avaliacao_decidida'));
  insert into resultado values ('histórico gravado',
    (select count(*) = 2 from lead_pipeline_history where lead_id = c.lead_id
       and change_type in ('evaluation_submitted','evaluation_approved') and metadata->>'evaluation_id' = v_id::text));

  -- 10. recusa + duplicar
  perform pg_temp.como(c.vendedor_id);
  v_id := criar_avaliacao(c.lead_id);
  update vehicle_evaluations set fipe_valor = 50000, km = 60000, valor_proposto = 42000 where id = v_id;
  insert into vehicle_evaluation_photos (empresa_id, evaluation_id, file_path)
    values (c.empresa_id, v_id, c.empresa_id || '/' || v_id || '/teste.jpg');
  perform enviar_avaliacao(v_id);
  execute 'reset role';
  perform pg_temp.como(c.admin_id);
  perform recusar_avaliacao(v_id, 'Valor acima do mercado');
  execute 'reset role';
  perform pg_temp.como(c.vendedor_id);
  declare v_dup uuid;
  begin
    v_dup := duplicar_avaliacao(v_id);
    insert into resultado values ('duplicada como rascunho com fotos',
      (select e.status = 'rascunho' and e.duplicada_de = v_id and e.km = 60000
              and (select count(*) from vehicle_evaluation_photos where evaluation_id = v_dup) = 1
         from vehicle_evaluations e where e.id = v_dup));
  end;
  execute 'reset role';
end $$;

select * from resultado;
rollback;
```

- [ ] **Step 2: Rodar e ver falhar**

Rodar o conteúdo com `execute_sql`.
Expected: erro `function criar_avaliacao(uuid) does not exist`.

- [ ] **Step 3: Escrever a migration das RPCs**

`supabase/migrations/20261130120100_vehicle_evaluations_rpcs.sql`:
```sql
-- RPCs do fluxo de avaliação de troca. Todas validam empresa do chamador.

create or replace function public.criar_avaliacao(p_lead_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_empresa uuid; v_id uuid;
begin
  select empresa_id into v_empresa from profiles where uuid = auth.uid();
  if v_empresa is null or not exists (select 1 from leads where id = p_lead_id and empresa_id = v_empresa) then
    raise exception 'Lead não encontrado';
  end if;

  insert into vehicle_evaluations (empresa_id, lead_id, created_by)
  values (v_empresa, p_lead_id, auth.uid())
  returning id into v_id;

  insert into vehicle_evaluation_checklist (empresa_id, evaluation_id, item_nome, categoria, ordem)
  select v_empresa, v_id, nome, categoria, ordem
  from evaluation_checklist_items
  where empresa_id = v_empresa and ativo;

  return v_id;
end $$;

create or replace function public.enviar_avaliacao(p_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare e vehicle_evaluations; v_vendedor text; v_admin uuid; v_desc text;
begin
  select * into e from vehicle_evaluations where id = p_id;
  if e.id is null or e.created_by <> auth.uid() then raise exception 'Avaliação não encontrada'; end if;
  if e.status <> 'rascunho' then raise exception 'Avaliação já foi enviada'; end if;
  if e.fipe_valor is null then raise exception 'Selecione o veículo na FIPE'; end if;
  if e.km is null then raise exception 'Informe a quilometragem'; end if;
  if coalesce(e.valor_proposto, 0) <= 0 then raise exception 'Informe o valor proposto'; end if;
  if not exists (select 1 from vehicle_evaluation_photos where evaluation_id = p_id) then
    raise exception 'Adicione pelo menos uma foto';
  end if;

  perform set_config('app.evaluation_rpc', 'on', true);
  update vehicle_evaluations set status = 'aguardando_aprovacao', enviado_em = now() where id = p_id;
  perform set_config('app.evaluation_rpc', 'off', true);

  select full_name into v_vendedor from profiles where uuid = auth.uid();
  v_desc := concat_ws(' ', e.modelo, e.ano_modelo);

  for v_admin in select uuid from profiles where empresa_id = e.empresa_id and is_admin loop
    perform criar_notificacao(e.empresa_id, v_admin, 'avaliacao_pendente',
      'Nova avaliação aguardando aprovação', concat_ws(' · ', v_desc, v_vendedor),
      '/avaliacoes?id=' || p_id, p_id);
  end loop;

  insert into lead_pipeline_history (lead_id, empresa_id, changed_by, changed_at, change_type, notes, metadata)
  values (e.lead_id, e.empresa_id, auth.uid(), now(), 'evaluation_submitted',
    concat_ws(' · ', v_desc, 'proposto R$ ' || to_char(e.valor_proposto, 'FM999G999G990D00')),
    jsonb_build_object('evaluation_id', p_id, 'valor_proposto', e.valor_proposto));

  return p_id;
end $$;

-- Decisão comum a aprovar/recusar.
create or replace function public._decidir_avaliacao(p_id uuid, p_aprovar boolean, p_valor numeric, p_motivo text)
returns uuid language plpgsql security definer set search_path = public as $$
declare e vehicle_evaluations; v_rows int; v_quem text; v_desc text;
begin
  select * into e from vehicle_evaluations where id = p_id;
  if e.id is null or not exists (
    select 1 from profiles where uuid = auth.uid() and is_admin and empresa_id = e.empresa_id
  ) then
    raise exception 'Apenas administradores da loja podem decidir avaliações';
  end if;
  if p_aprovar and coalesce(p_valor, 0) <= 0 then raise exception 'Informe o valor aprovado'; end if;
  if not p_aprovar and coalesce(trim(p_motivo), '') = '' then raise exception 'Informe o motivo da recusa'; end if;

  perform set_config('app.evaluation_rpc', 'on', true);
  update vehicle_evaluations set
    status = case when p_aprovar then 'aprovada' else 'recusada' end,
    valor_aprovado = case when p_aprovar then p_valor else null end,
    motivo_recusa = case when p_aprovar then null else trim(p_motivo) end,
    decidido_por = auth.uid(),
    decidido_em = now()
  where id = p_id and status = 'aguardando_aprovacao';
  get diagnostics v_rows = row_count;
  perform set_config('app.evaluation_rpc', 'off', true);

  if v_rows = 0 then
    select p.full_name into v_quem from vehicle_evaluations v left join profiles p on p.uuid = v.decidido_por where v.id = p_id;
    raise exception 'Avaliação já decidida por %', coalesce(v_quem, 'outro usuário');
  end if;

  v_desc := concat_ws(' ', e.modelo, e.ano_modelo);

  perform criar_notificacao(e.empresa_id, e.created_by, 'avaliacao_decidida',
    case when p_aprovar then 'Avaliação aprovada' else 'Avaliação recusada' end,
    case when p_aprovar then concat_ws(' · ', v_desc, 'R$ ' || to_char(p_valor, 'FM999G999G990D00'))
         else concat_ws(' · ', v_desc, trim(p_motivo)) end,
    '/avaliacoes?id=' || p_id, p_id);

  -- Pedido resolvido: some da lista dos admins.
  update notificacoes set lida_em = now()
  where ref_id = p_id and tipo = 'avaliacao_pendente' and lida_em is null;

  insert into lead_pipeline_history (lead_id, empresa_id, changed_by, changed_at, change_type, notes, metadata)
  values (e.lead_id, e.empresa_id, auth.uid(), now(),
    case when p_aprovar then 'evaluation_approved' else 'evaluation_rejected' end,
    case when p_aprovar then concat_ws(' · ', v_desc, 'aprovado R$ ' || to_char(p_valor, 'FM999G999G990D00'))
         else concat_ws(' · ', v_desc, trim(p_motivo)) end,
    jsonb_build_object('evaluation_id', p_id, 'valor_aprovado', p_valor, 'motivo', p_motivo));

  return p_id;
end $$;
revoke execute on function public._decidir_avaliacao(uuid, boolean, numeric, text) from public, anon, authenticated;

create or replace function public.aprovar_avaliacao(p_id uuid, p_valor numeric)
returns uuid language sql security definer set search_path = public as $$
  select public._decidir_avaliacao(p_id, true, p_valor, null)
$$;

create or replace function public.recusar_avaliacao(p_id uuid, p_motivo text)
returns uuid language sql security definer set search_path = public as $$
  select public._decidir_avaliacao(p_id, false, null, p_motivo)
$$;

create or replace function public.duplicar_avaliacao(p_id uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare e vehicle_evaluations; v_id uuid;
begin
  select * into e from vehicle_evaluations where id = p_id;
  if e.id is null or e.empresa_id <> (select empresa_id from profiles where uuid = auth.uid()) then
    raise exception 'Avaliação não encontrada';
  end if;
  if e.status <> 'recusada' then raise exception 'Só avaliações recusadas podem ser refeitas'; end if;

  insert into vehicle_evaluations (empresa_id, lead_id, created_by, duplicada_de,
    fipe_marca_codigo, fipe_modelo_codigo, fipe_ano_codigo, marca, modelo, ano_modelo, combustivel,
    fipe_codigo, fipe_valor, fipe_mes_referencia, placa, km, cor, observacoes, valor_proposto)
  values (e.empresa_id, e.lead_id, auth.uid(), p_id,
    e.fipe_marca_codigo, e.fipe_modelo_codigo, e.fipe_ano_codigo, e.marca, e.modelo, e.ano_modelo, e.combustivel,
    e.fipe_codigo, e.fipe_valor, e.fipe_mes_referencia, e.placa, e.km, e.cor, e.observacoes, e.valor_proposto)
  returning id into v_id;

  insert into vehicle_evaluation_checklist (empresa_id, evaluation_id, item_nome, categoria, ordem, estado, observacao)
  select empresa_id, v_id, item_nome, categoria, ordem, estado, observacao
  from vehicle_evaluation_checklist where evaluation_id = p_id;

  insert into vehicle_evaluation_repairs (empresa_id, evaluation_id, descricao, custo, ordem)
  select empresa_id, v_id, descricao, custo, ordem from vehicle_evaluation_repairs where evaluation_id = p_id;

  -- Mesmo arquivo no storage; removido só quando nenhuma linha o referenciar.
  insert into vehicle_evaluation_photos (empresa_id, evaluation_id, file_path, ordem)
  select empresa_id, v_id, file_path, ordem from vehicle_evaluation_photos where evaluation_id = p_id;

  return v_id;
end $$;

grant execute on function public.criar_avaliacao(uuid) to authenticated;
grant execute on function public.enviar_avaliacao(uuid) to authenticated;
grant execute on function public.aprovar_avaliacao(uuid, numeric) to authenticated;
grant execute on function public.recusar_avaliacao(uuid, text) to authenticated;
grant execute on function public.duplicar_avaliacao(uuid) to authenticated;
```

Observação: `aprovar_avaliacao`/`recusar_avaliacao` são `security definer` e chamam `_decidir_avaliacao` como dono, por isso o `revoke` do helper não as afeta; `auth.uid()` continua sendo o chamador (vem do JWT, não do role).

- [ ] **Step 4: Pedir autorização e aplicar**

Mostrar ao usuário o resumo (5 RPCs + helper interno). Só com "sim": `apply_migration` (name: `vehicle_evaluations_rpcs`).

- [ ] **Step 5: Rodar o teste SQL e ver passar**

Rodar `supabase/tests/vehicle_evaluations.sql` com `execute_sql`.
Expected: todas as linhas de `resultado` com `ok = true` (11 linhas). O `rollback` final garante que nada fica no banco — confirmar com `select count(*) from vehicle_evaluations` = 0.

- [ ] **Step 6: Rodar advisors de segurança**

Usar `get_advisors` (type: `security`) e confirmar que não há aviso novo sobre as tabelas/funções criadas (RLS desabilitado, search_path mutável).

- [ ] **Step 7: Commit**

```bash
git add supabase/migrations/20261130120100_vehicle_evaluations_rpcs.sql supabase/tests/vehicle_evaluations.sql
git commit -m "feat(avaliacoes): RPCs de envio, aprovação, recusa e duplicação"
```

---

### Task 4: Tipos + serviço FIPE + hook com cache

**Files:**
- Create: `src/types/evaluation.ts`
- Create: `src/services/fipeService.ts`
- Test: `src/services/fipeService.test.ts`
- Create: `src/hooks/useFipe.ts`

**Interfaces:**
- Produces:
  - Tipos de `src/types/evaluation.ts` (abaixo) — usados por todas as tasks seguintes.
  - `parseFipePrice(price: string): number`
  - `getMarcas(): Promise<FipeOption[]>`, `getModelos(marca: string): Promise<FipeOption[]>`, `getAnos(marca: string, modelo: string): Promise<FipeOption[]>`, `getValor(marca: string, modelo: string, ano: string): Promise<FipeValor>`
  - Hooks `useFipeMarcas()`, `useFipeModelos(marca?: string)`, `useFipeAnos(marca?: string, modelo?: string)`, cada um retornando o `UseQueryResult<FipeOption[]>`.

- [ ] **Step 1: Criar os tipos**

`src/types/evaluation.ts`:
```ts
export type EvaluationStatus = 'rascunho' | 'aguardando_aprovacao' | 'aprovada' | 'recusada'
export type ChecklistEstado = 'ok' | 'avaria' | 'reparar'

export interface VehicleEvaluation {
  id: string
  empresa_id: string
  lead_id: string
  created_by: string
  status: EvaluationStatus
  fipe_marca_codigo: string | null
  fipe_modelo_codigo: string | null
  fipe_ano_codigo: string | null
  marca: string | null
  modelo: string | null
  ano_modelo: string | null
  combustivel: string | null
  fipe_codigo: string | null
  fipe_valor: number | null
  fipe_mes_referencia: string | null
  placa: string | null
  km: number | null
  cor: string | null
  observacoes: string | null
  valor_proposto: number | null
  valor_aprovado: number | null
  motivo_recusa: string | null
  enviado_em: string | null
  decidido_por: string | null
  decidido_em: string | null
  duplicada_de: string | null
  created_at: string
  updated_at: string
}

/** Campos que o vendedor edita no rascunho (update direto, protegido por RLS). */
export type EvaluationDraftFields = Partial<Pick<VehicleEvaluation,
  | 'fipe_marca_codigo' | 'fipe_modelo_codigo' | 'fipe_ano_codigo'
  | 'marca' | 'modelo' | 'ano_modelo' | 'combustivel'
  | 'fipe_codigo' | 'fipe_valor' | 'fipe_mes_referencia'
  | 'placa' | 'km' | 'cor' | 'observacoes' | 'valor_proposto'
>>

export interface EvaluationPhoto {
  id: string
  evaluation_id: string
  file_path: string
  ordem: number
  /** URL assinada, preenchida pelo serviço */
  url?: string
}

export interface EvaluationRepair {
  id: string
  evaluation_id: string
  descricao: string
  custo: number
  ordem: number
}

export interface EvaluationChecklistAnswer {
  id: string
  evaluation_id: string
  item_nome: string
  categoria: string
  ordem: number
  estado: ChecklistEstado | null
  observacao: string | null
}

export interface ChecklistItemConfig {
  id: string
  empresa_id: string
  nome: string
  categoria: string
  ordem: number
  ativo: boolean
}

export interface EvaluationListItem extends VehicleEvaluation {
  lead: { id: string; name: string } | null
  autor: { full_name: string } | null
  capa_url: string | null
}

export interface EvaluationDetail {
  evaluation: VehicleEvaluation
  photos: EvaluationPhoto[]
  repairs: EvaluationRepair[]
  checklist: EvaluationChecklistAnswer[]
  autorNome: string | null
  decisorNome: string | null
}

export interface EvaluationListFilters {
  status?: EvaluationStatus
  autorId?: string
  /** yyyy-mm-dd, horário de Brasília */
  dataInicio?: string
  dataFim?: string
  busca?: string
  leadId?: string
}

export interface FipeOption {
  code: string
  name: string
}

export interface FipeValor {
  valor: number
  mesReferencia: string
  codigoFipe: string
  marca: string
  modelo: string
  anoModelo: string
  combustivel: string
}
```

- [ ] **Step 2: Escrever teste que falha para `parseFipePrice`**

`src/services/fipeService.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import { parseFipePrice } from './fipeService'

describe('parseFipePrice', () => {
  it('converte o formato da API', () => {
    expect(parseFipePrice('R$ 27.116,00')).toBe(27116)
    expect(parseFipePrice('R$ 1.234.567,89')).toBe(1234567.89)
    expect(parseFipePrice('R$ 950,50')).toBe(950.5)
  })
  it('lança em formato inválido', () => {
    expect(() => parseFipePrice('indisponível')).toThrow()
  })
})
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test -- src/services/fipeService.test.ts`
Expected: FAIL — `Failed to resolve import "./fipeService"`.

- [ ] **Step 4: Implementar o serviço**

`src/services/fipeService.ts`:
```ts
import type { FipeOption, FipeValor } from '../types/evaluation'

// API pública Parallelum (sem token: 500 req/dia por IP). Trocar a fonte = mudar só este arquivo.
const BASE = 'https://fipe.parallelum.com.br/api/v2/cars'

export function parseFipePrice(price: string): number {
  const digits = price.replace(/[^\d,]/g, '').replace(',', '.')
  const value = Number(digits)
  if (!digits || Number.isNaN(value)) throw new Error(`Preço FIPE inválido: ${price}`)
  return value
}

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) {
    throw new Error(res.status === 429 ? 'Limite diário da consulta FIPE atingido' : 'Falha ao consultar a FIPE')
  }
  return res.json() as Promise<T>
}

export function getMarcas(): Promise<FipeOption[]> {
  return get<FipeOption[]>('/brands')
}

export function getModelos(marca: string): Promise<FipeOption[]> {
  return get<FipeOption[]>(`/brands/${marca}/models`)
}

export function getAnos(marca: string, modelo: string): Promise<FipeOption[]> {
  return get<FipeOption[]>(`/brands/${marca}/models/${modelo}/years`)
}

interface FipeApiValor {
  price: string
  brand: string
  model: string
  modelYear: number
  fuel: string
  codeFipe: string
  referenceMonth: string
}

export async function getValor(marca: string, modelo: string, ano: string): Promise<FipeValor> {
  const r = await get<FipeApiValor>(`/brands/${marca}/models/${modelo}/years/${ano}`)
  return {
    valor: parseFipePrice(r.price),
    mesReferencia: r.referenceMonth,
    codigoFipe: r.codeFipe,
    marca: r.brand,
    modelo: r.model,
    anoModelo: String(r.modelYear),
    combustivel: r.fuel,
  }
}
```

- [ ] **Step 5: Rodar e ver passar**

Run: `npm test -- src/services/fipeService.test.ts`
Expected: PASS.

- [ ] **Step 6: Hook com cache em localStorage**

`src/hooks/useFipe.ts`:
```ts
import { useQuery } from '@tanstack/react-query'
import { getAnos, getMarcas, getModelos } from '../services/fipeService'
import type { FipeOption } from '../types/evaluation'

const DIA = 24 * 60 * 60 * 1000
const TTL = 7 * DIA

// Marcas/modelos/anos mudam pouco: guarda 7 dias no localStorage para poupar o limite diário da API.
async function cached(key: string, fetcher: () => Promise<FipeOption[]>): Promise<FipeOption[]> {
  const storageKey = `fipe:${key}`
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw) {
      const { at, data } = JSON.parse(raw) as { at: number; data: FipeOption[] }
      if (Date.now() - at < TTL) return data
    }
  } catch {
    // cache corrompido: ignora e busca de novo
  }
  const data = await fetcher()
  try {
    localStorage.setItem(storageKey, JSON.stringify({ at: Date.now(), data }))
  } catch {
    // storage cheio: segue sem cache
  }
  return data
}

export function useFipeMarcas() {
  return useQuery({
    queryKey: ['fipe', 'marcas'],
    queryFn: () => cached('marcas', getMarcas),
    staleTime: DIA,
    retry: 1,
  })
}

export function useFipeModelos(marca?: string) {
  return useQuery({
    queryKey: ['fipe', 'modelos', marca],
    queryFn: () => cached(`modelos:${marca}`, () => getModelos(marca!)),
    enabled: !!marca,
    staleTime: DIA,
    retry: 1,
  })
}

export function useFipeAnos(marca?: string, modelo?: string) {
  return useQuery({
    queryKey: ['fipe', 'anos', marca, modelo],
    queryFn: () => cached(`anos:${marca}:${modelo}`, () => getAnos(marca!, modelo!)),
    enabled: !!marca && !!modelo,
    staleTime: DIA,
    retry: 1,
  })
}
```

- [ ] **Step 7: Typecheck e commit**

Run: `npx tsc -b && npm test`
Expected: sem erros, todos os testes passando.
```bash
git add src/types/evaluation.ts src/services/fipeService.ts src/services/fipeService.test.ts src/hooks/useFipe.ts
git commit -m "feat(avaliacoes): tipos, serviço FIPE e hooks com cache"
```

---

### Task 5: Serviço de avaliações, compressão de foto e hooks

**Files:**
- Create: `src/utils/imageCompression.ts`
- Create: `src/services/evaluationService.ts`
- Create: `src/hooks/useEvaluations.ts`
- Modify: `src/services/leadService.ts:2078-2092` (`deleteLead`)

**Interfaces:**
- Consumes: tipos da Task 4; RPCs da Task 3.
- Produces:
  - `compressImage(file: File, maxSide?: number, quality?: number): Promise<Blob>`
  - `evaluationService`: `listByLead(leadId)`, `list(filters)`, `countPendentes()`, `getDetail(id)`, `create(leadId)`, `updateDraft(id, fields)`, `remove(id)`, `submit(id)`, `approve(id, valor)`, `reject(id, motivo)`, `duplicate(id)`, `uploadPhoto(evaluation, file, ordem)`, `removePhoto(photo)`, `reorderPhotos(photos)`, `setChecklistAnswer(id, estado, observacao)`, `addRepair(evaluation, descricao, custo, ordem)`, `updateRepair(id, fields)`, `removeRepair(id)`, `listChecklistItems()`, `createChecklistItem(nome, categoria, ordem)`, `updateChecklistItem(id, fields)`, `reorderChecklistItems(items)`
  - `evaluationKeys` e hooks: `useLeadEvaluations(leadId?)`, `useEvaluationList(filters)`, `useEvaluationDetail(id?)`, `usePendingEvaluationsCount(enabled)`, `useEvaluationActions()` (retorna `{ invalidate(id?: string) }`)

- [ ] **Step 1: Compressão de imagem**

`src/utils/imageCompression.ts`:
```ts
// Reduz fotos do celular (5–10 MB) para JPEG de até maxSide px antes do upload.
export async function compressImage(file: File, maxSide = 1600, quality = 0.8): Promise<Blob> {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(bitmap.width * scale)
  canvas.height = Math.round(bitmap.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas indisponível')
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Falha ao comprimir foto'))), 'image/jpeg', quality)
  )
}
```

- [ ] **Step 2: Serviço**

`src/services/evaluationService.ts`:
```ts
import { supabase } from './supabaseClient'
import { getUserEmpresaId } from './authService'
import { compressImage } from '../utils/imageCompression'
import type {
  ChecklistEstado,
  ChecklistItemConfig,
  EvaluationChecklistAnswer,
  EvaluationDetail,
  EvaluationDraftFields,
  EvaluationListFilters,
  EvaluationListItem,
  EvaluationPhoto,
  EvaluationRepair,
  VehicleEvaluation,
} from '../types/evaluation'

const BUCKET = 'vehicle-evaluations'
const SIGNED_TTL = 60 * 60

function fail(msg: string, error: { message: string } | null): never {
  throw new Error(error ? `${msg}: ${error.message}` : msg)
}

async function signUrls(paths: string[]): Promise<Record<string, string>> {
  const unique = [...new Set(paths)]
  if (unique.length === 0) return {}
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(unique, SIGNED_TTL)
  if (error) fail('Erro ao carregar fotos', error)
  return Object.fromEntries((data ?? []).filter((d) => d.signedUrl).map((d) => [d.path!, d.signedUrl]))
}

const LIST_SELECT =
  '*, lead:leads(id, name), autor:profiles!vehicle_evaluations_created_by_fkey(full_name), photos:vehicle_evaluation_photos(file_path, ordem)'

type ListRow = VehicleEvaluation & {
  lead: { id: string; name: string } | null
  autor: { full_name: string } | null
  photos: { file_path: string; ordem: number }[]
}

async function withCovers(rows: ListRow[]): Promise<EvaluationListItem[]> {
  const capas = rows.map((r) => [...r.photos].sort((a, b) => a.ordem - b.ordem)[0]?.file_path ?? null)
  const urls = await signUrls(capas.filter((p): p is string => !!p))
  return rows.map((row, i) => {
    const { photos, ...r } = row
    void photos
    const capa = capas[i]
    return { ...r, capa_url: capa ? urls[capa] ?? null : null }
  })
}

// Filtros comuns às duas buscas de list() (por campos do carro e por nome do cliente).
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function applyBaseFilters(q: any, f: EvaluationListFilters) {
  if (f.status) q = q.eq('status', f.status)
  if (f.autorId) q = q.eq('created_by', f.autorId)
  if (f.leadId) q = q.eq('lead_id', f.leadId)
  if (f.dataInicio) q = q.gte('created_at', inicioDiaBR(f.dataInicio))
  if (f.dataFim) q = q.lte('created_at', fimDiaBR(f.dataFim))
  return q
}

function sortRows(rows: ListRow[], f: EvaluationListFilters): ListRow[] {
  // Aguardando: mais antigas primeiro (fila); demais: mais recentes primeiro.
  return [...rows].sort((a, b) =>
    f.status === 'aguardando_aprovacao'
      ? (a.enviado_em ?? '').localeCompare(b.enviado_em ?? '')
      : b.created_at.localeCompare(a.created_at)
  )
}

// Início/fim do dia em Brasília (UTC-3) para filtros por data.
const inicioDiaBR = (d: string) => `${d}T00:00:00-03:00`
const fimDiaBR = (d: string) => `${d}T23:59:59.999-03:00`

export const evaluationService = {
  async listByLead(leadId: string): Promise<EvaluationListItem[]> {
    const { data, error } = await supabase
      .from('vehicle_evaluations')
      .select(LIST_SELECT)
      .eq('lead_id', leadId)
      .order('created_at', { ascending: false })
    if (error) fail('Erro ao carregar avaliações', error)
    return withCovers((data ?? []) as ListRow[])
  },

  async list(filters: EvaluationListFilters): Promise<EvaluationListItem[]> {
    const termo = filters.busca?.trim().replace(/[%,()]/g, '')
    let q = applyBaseFilters(supabase.from('vehicle_evaluations').select(LIST_SELECT), filters)
    if (termo) q = q.or(`placa.ilike.%${termo}%,modelo.ilike.%${termo}%,marca.ilike.%${termo}%`)
    const { data, error } = await q.order('created_at', { ascending: false }).limit(200)
    if (error) fail('Erro ao carregar avaliações', error)
    let rows = (data ?? []) as ListRow[]

    // Nome do cliente: o .or acima não atravessa o join, então busca à parte com !inner e une.
    if (termo) {
      const porLead = await applyBaseFilters(
        supabase.from('vehicle_evaluations').select(LIST_SELECT.replace('lead:leads(', 'lead:leads!inner(')),
        filters
      ).ilike('lead.name', `%${termo}%`).limit(200)
      if (porLead.error) fail('Erro ao buscar por cliente', porLead.error)
      const ids = new Set(rows.map((r) => r.id))
      rows = [...rows, ...((porLead.data ?? []) as ListRow[]).filter((r) => !ids.has(r.id))]
    }
    return withCovers(sortRows(rows, filters))
  },

  async countPendentes(): Promise<number> {
    const { count, error } = await supabase
      .from('vehicle_evaluations')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'aguardando_aprovacao')
    if (error) fail('Erro ao contar avaliações', error)
    return count ?? 0
  },

  async getDetail(id: string): Promise<EvaluationDetail> {
    const [ev, photos, repairs, checklist] = await Promise.all([
      supabase
        .from('vehicle_evaluations')
        .select('*, autor:profiles!vehicle_evaluations_created_by_fkey(full_name), decisor:profiles!vehicle_evaluations_decidido_por_fkey(full_name)')
        .eq('id', id)
        .single(),
      supabase.from('vehicle_evaluation_photos').select('*').eq('evaluation_id', id).order('ordem'),
      supabase.from('vehicle_evaluation_repairs').select('*').eq('evaluation_id', id).order('ordem'),
      supabase.from('vehicle_evaluation_checklist').select('*').eq('evaluation_id', id).order('ordem'),
    ])
    if (ev.error) fail('Erro ao carregar avaliação', ev.error)
    const photoRows = (photos.data ?? []) as EvaluationPhoto[]
    const urls = await signUrls(photoRows.map((p) => p.file_path))
    const { autor, decisor, ...evaluation } = ev.data as VehicleEvaluation & {
      autor: { full_name: string } | null
      decisor: { full_name: string } | null
    }
    return {
      evaluation,
      photos: photoRows.map((p) => ({ ...p, url: urls[p.file_path] })),
      repairs: (repairs.data ?? []) as EvaluationRepair[],
      checklist: (checklist.data ?? []) as EvaluationChecklistAnswer[],
      autorNome: autor?.full_name ?? null,
      decisorNome: decisor?.full_name ?? null,
    }
  },

  async create(leadId: string): Promise<string> {
    const { data, error } = await supabase.rpc('criar_avaliacao', { p_lead_id: leadId })
    if (error) fail('Erro ao criar avaliação', error)
    return data as string
  },

  async updateDraft(id: string, fields: EvaluationDraftFields): Promise<void> {
    const { error } = await supabase.from('vehicle_evaluations').update(fields).eq('id', id)
    if (error) fail('Erro ao salvar avaliação', error)
  },

  async remove(id: string): Promise<void> {
    const { data: photos } = await supabase.from('vehicle_evaluation_photos').select('*').eq('evaluation_id', id)
    const { error } = await supabase.from('vehicle_evaluations').delete().eq('id', id)
    if (error) fail('Erro ao excluir avaliação', error)
    await removeOrphanFiles(((photos ?? []) as EvaluationPhoto[]).map((p) => p.file_path))
  },

  async submit(id: string): Promise<void> {
    const { error } = await supabase.rpc('enviar_avaliacao', { p_id: id })
    if (error) fail('Não foi possível enviar', error)
  },

  async approve(id: string, valor: number): Promise<void> {
    const { error } = await supabase.rpc('aprovar_avaliacao', { p_id: id, p_valor: valor })
    if (error) fail('Não foi possível aprovar', error)
  },

  async reject(id: string, motivo: string): Promise<void> {
    const { error } = await supabase.rpc('recusar_avaliacao', { p_id: id, p_motivo: motivo })
    if (error) fail('Não foi possível recusar', error)
  },

  async duplicate(id: string): Promise<string> {
    const { data, error } = await supabase.rpc('duplicar_avaliacao', { p_id: id })
    if (error) fail('Não foi possível duplicar', error)
    return data as string
  },

  async uploadPhoto(evaluation: VehicleEvaluation, file: File, ordem: number): Promise<EvaluationPhoto> {
    const blob = await compressImage(file)
    const path = `${evaluation.empresa_id}/${evaluation.id}/${crypto.randomUUID()}.jpg`
    const up = await supabase.storage.from(BUCKET).upload(path, blob, { contentType: 'image/jpeg' })
    if (up.error) fail('Erro ao enviar foto', up.error)
    const { data, error } = await supabase
      .from('vehicle_evaluation_photos')
      .insert({ empresa_id: evaluation.empresa_id, evaluation_id: evaluation.id, file_path: path, ordem })
      .select()
      .single()
    if (error) {
      await supabase.storage.from(BUCKET).remove([path])
      fail('Erro ao salvar foto', error)
    }
    const urls = await signUrls([path])
    return { ...(data as EvaluationPhoto), url: urls[path] }
  },

  async removePhoto(photo: EvaluationPhoto): Promise<void> {
    const { error } = await supabase.from('vehicle_evaluation_photos').delete().eq('id', photo.id)
    if (error) fail('Erro ao remover foto', error)
    await removeOrphanFiles([photo.file_path])
  },

  async reorderPhotos(photos: EvaluationPhoto[]): Promise<void> {
    await Promise.all(
      photos.map((p, i) => supabase.from('vehicle_evaluation_photos').update({ ordem: i }).eq('id', p.id))
    )
  },

  async setChecklistAnswer(id: string, estado: ChecklistEstado | null, observacao: string | null): Promise<void> {
    const { error } = await supabase.from('vehicle_evaluation_checklist').update({ estado, observacao }).eq('id', id)
    if (error) fail('Erro ao salvar checklist', error)
  },

  async addRepair(evaluation: VehicleEvaluation, descricao: string, custo: number, ordem: number): Promise<EvaluationRepair> {
    const { data, error } = await supabase
      .from('vehicle_evaluation_repairs')
      .insert({ empresa_id: evaluation.empresa_id, evaluation_id: evaluation.id, descricao, custo, ordem })
      .select()
      .single()
    if (error) fail('Erro ao adicionar reparo', error)
    return data as EvaluationRepair
  },

  async updateRepair(id: string, fields: Partial<Pick<EvaluationRepair, 'descricao' | 'custo'>>): Promise<void> {
    const { error } = await supabase.from('vehicle_evaluation_repairs').update(fields).eq('id', id)
    if (error) fail('Erro ao salvar reparo', error)
  },

  async removeRepair(id: string): Promise<void> {
    const { error } = await supabase.from('vehicle_evaluation_repairs').delete().eq('id', id)
    if (error) fail('Erro ao remover reparo', error)
  },

  async listChecklistItems(): Promise<ChecklistItemConfig[]> {
    const { data, error } = await supabase.from('evaluation_checklist_items').select('*').order('ordem')
    if (error) fail('Erro ao carregar checklist', error)
    return (data ?? []) as ChecklistItemConfig[]
  },

  async createChecklistItem(nome: string, categoria: string, ordem: number): Promise<void> {
    const empresaId = await getUserEmpresaId()
    const { error } = await supabase
      .from('evaluation_checklist_items')
      .insert({ empresa_id: empresaId, nome, categoria, ordem })
    if (error) fail('Erro ao adicionar item', error)
  },

  async updateChecklistItem(id: string, fields: Partial<Pick<ChecklistItemConfig, 'nome' | 'categoria' | 'ativo'>>): Promise<void> {
    const { error } = await supabase.from('evaluation_checklist_items').update(fields).eq('id', id)
    if (error) fail('Erro ao salvar item', error)
  },

  async reorderChecklistItems(items: ChecklistItemConfig[]): Promise<void> {
    await Promise.all(
      items.map((it, i) => supabase.from('evaluation_checklist_items').update({ ordem: i }).eq('id', it.id))
    )
  },
}

// Apaga do storage só arquivos que nenhuma outra avaliação (duplicada) ainda usa.
async function removeOrphanFiles(paths: string[]): Promise<void> {
  if (paths.length === 0) return
  const { data } = await supabase.from('vehicle_evaluation_photos').select('file_path').in('file_path', paths)
  const emUso = new Set((data ?? []).map((r: { file_path: string }) => r.file_path))
  const orfaos = paths.filter((p) => !emUso.has(p))
  if (orfaos.length) await supabase.storage.from(BUCKET).remove(orfaos)
}
```

Nota: os joins `profiles!vehicle_evaluations_created_by_fkey` / `profiles!vehicle_evaluations_decidido_por_fkey` usam as FKs nomeadas criadas na Task 2.

- [ ] **Step 3: Hooks**

`src/hooks/useEvaluations.ts`:
```ts
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { evaluationService } from '../services/evaluationService'
import type { EvaluationListFilters } from '../types/evaluation'

export const evaluationKeys = {
  all: ['evaluations'] as const,
  byLead: (leadId: string) => ['evaluations', 'lead', leadId] as const,
  list: (filters: EvaluationListFilters) => ['evaluations', 'list', filters] as const,
  detail: (id: string) => ['evaluations', 'detail', id] as const,
  pendentes: ['evaluations', 'pendentes'] as const,
}

export function useLeadEvaluations(leadId?: string) {
  return useQuery({
    queryKey: evaluationKeys.byLead(leadId ?? ''),
    queryFn: () => evaluationService.listByLead(leadId!),
    enabled: !!leadId,
  })
}

export function useEvaluationList(filters: EvaluationListFilters) {
  return useQuery({
    queryKey: evaluationKeys.list(filters),
    queryFn: () => evaluationService.list(filters),
  })
}

export function useEvaluationDetail(id?: string) {
  return useQuery({
    queryKey: evaluationKeys.detail(id ?? ''),
    queryFn: () => evaluationService.getDetail(id!),
    enabled: !!id,
  })
}

export function usePendingEvaluationsCount(enabled: boolean) {
  return useQuery({
    queryKey: evaluationKeys.pendentes,
    queryFn: () => evaluationService.countPendentes(),
    enabled,
    refetchInterval: 60_000,
  })
}

/** Invalida listas (lead, página, contador) e, se informado, o detalhe. */
export function useEvaluationActions() {
  const qc = useQueryClient()
  return {
    invalidate: async (id?: string) => {
      await qc.invalidateQueries({ queryKey: ['evaluations', 'lead'] })
      await qc.invalidateQueries({ queryKey: ['evaluations', 'list'] })
      await qc.invalidateQueries({ queryKey: evaluationKeys.pendentes })
      if (id) await qc.invalidateQueries({ queryKey: evaluationKeys.detail(id) })
    },
  }
}
```

- [ ] **Step 4: Limpar fotos ao excluir lead**

As linhas somem pelo `on delete cascade`, mas os arquivos do bucket não. Em `src/services/leadService.ts`, substituir o corpo final de `deleteLead` (~linha 2088, o `return supabase.rpc('delete_lead_cascade', ...)`) por:
```ts
  // Fotos de avaliações de troca: duplicadas só existem dentro do mesmo lead, então todas podem sair.
  const { data: fotos } = await supabase
    .from('vehicle_evaluation_photos')
    .select('file_path, vehicle_evaluations!inner(lead_id)')
    .eq('vehicle_evaluations.lead_id', id)
  const paths = [...new Set((fotos ?? []).map((f: { file_path: string }) => f.file_path))]

  const result = await supabase.rpc('delete_lead_cascade', {
    p_lead_id: id,
    p_empresa_id: empresaId
  })
  if (!result.error && paths.length) {
    await supabase.storage.from('vehicle-evaluations').remove(paths)
  }
  return result
```

- [ ] **Step 5: Typecheck**

Run: `npx tsc -b`
Expected: sem erros.

- [ ] **Step 6: Smoke test do serviço contra o banco**

Com o dev server (`preview_start` no projeto; se não houver `.claude/launch.json`, criar com `npm run dev` na porta 5173) e logado como vendedor de uma loja de veículos, no console do navegador (`javascript_tool`):
```js
const { evaluationService } = await import('/src/services/evaluationService.ts')
const id = await evaluationService.create('<lead_id de teste>')
const d = await evaluationService.getDetail(id)
console.log(d.checklist.length > 0, d.evaluation.status)
await evaluationService.remove(id)
```
Expected: `true 'rascunho'`, sem erro. (Pegar `lead_id` de teste com o usuário, nunca um lead aleatório de produção.)

- [ ] **Step 7: Commit**

```bash
git add src/utils/imageCompression.ts src/services/evaluationService.ts src/hooks/useEvaluations.ts src/services/leadService.ts
git commit -m "feat(avaliacoes): serviço, compressão de fotos e hooks"
```

---

### Task 6: EvaluationModal (blocos, autosave, rodapé)

**Files:**
- Create: `src/components/avaliacoes/EvaluationStatusBadge.tsx`
- Create: `src/components/avaliacoes/FipeVehicleFields.tsx`
- Create: `src/components/avaliacoes/EvaluationPhotos.tsx`
- Create: `src/components/avaliacoes/EvaluationChecklist.tsx`
- Create: `src/components/avaliacoes/EvaluationRepairs.tsx`
- Create: `src/components/avaliacoes/EvaluationValueSummary.tsx`
- Create: `src/components/avaliacoes/EvaluationFooter.tsx`
- Create: `src/components/avaliacoes/EvaluationModal.tsx`

**Interfaces:**
- Consumes: `evaluationService`, `useEvaluationDetail`, `useEvaluationActions` (Task 5); `useFipeMarcas/Modelos/Anos`, `getValor` (Task 4); `totalReparos`, `valorReferencia`, `percentualFipe`, `validarEnvio` (Task 1); `useAuthContext()` → `{ profile, isAdmin }`; `useToastContext()` → `{ showSuccess, showError }`; `formatCurrency` de `src/utils/validation`.
- Produces:
  - `<EvaluationStatusBadge status={EvaluationStatus} />`
  - `<EvaluationModal evaluationId={string | null} onClose={() => void} onOpenEvaluation={(id: string) => void} />` — `onOpenEvaluation` é chamado após "Duplicar e refazer" com o id novo.

- [ ] **Step 1: Badge**

`src/components/avaliacoes/EvaluationStatusBadge.tsx`:
```tsx
import type { EvaluationStatus } from '../../types/evaluation'

const MAP: Record<EvaluationStatus, { label: string; cls: string }> = {
  rascunho: { label: 'Rascunho', cls: 'bg-gray-100 text-gray-700' },
  aguardando_aprovacao: { label: 'Aguardando', cls: 'bg-amber-100 text-amber-800' },
  aprovada: { label: 'Aprovada', cls: 'bg-green-100 text-green-800' },
  recusada: { label: 'Recusada', cls: 'bg-red-100 text-red-700' },
}

export function EvaluationStatusBadge({ status }: { status: EvaluationStatus }) {
  const s = MAP[status]
  return <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-semibold ${s.cls}`}>{s.label}</span>
}
```

- [ ] **Step 2: Bloco Veículo (FIPE)**

`src/components/avaliacoes/FipeVehicleFields.tsx`:
```tsx
import { useState } from 'react'
import { useFipeAnos, useFipeMarcas, useFipeModelos } from '../../hooks/useFipe'
import { getValor } from '../../services/fipeService'
import type { EvaluationDraftFields, VehicleEvaluation } from '../../types/evaluation'
import { formatCurrency } from '../../utils/validation'

interface Props {
  evaluation: VehicleEvaluation
  readOnly: boolean
  onChange: (fields: EvaluationDraftFields) => void
}

const input = 'w-full rounded-lg border border-gray-300 px-3 py-2.5 text-sm focus:border-orange-500 focus:ring-orange-500 disabled:bg-gray-50'

function QueryError({ onRetry }: { onRetry: () => void }) {
  return (
    <p className="text-xs text-red-600 mt-1">
      Falha ao consultar a FIPE.{' '}
      <button type="button" className="underline font-medium" onClick={onRetry}>Tentar novamente</button>
    </p>
  )
}

export function FipeVehicleFields({ evaluation: e, readOnly, onChange }: Props) {
  const marcas = useFipeMarcas()
  const modelos = useFipeModelos(e.fipe_marca_codigo ?? undefined)
  const anos = useFipeAnos(e.fipe_marca_codigo ?? undefined, e.fipe_modelo_codigo ?? undefined)
  const [buscandoValor, setBuscandoValor] = useState(false)
  const [erroValor, setErroValor] = useState<string | null>(null)

  const limparFipe: EvaluationDraftFields = {
    fipe_valor: null, fipe_mes_referencia: null, fipe_codigo: null, ano_modelo: null, combustivel: null,
  }

  const escolherAno = async (ano: string) => {
    onChange({ fipe_ano_codigo: ano, ...limparFipe })
    if (!ano || !e.fipe_marca_codigo || !e.fipe_modelo_codigo) return
    setBuscandoValor(true)
    setErroValor(null)
    try {
      const v = await getValor(e.fipe_marca_codigo, e.fipe_modelo_codigo, ano)
      onChange({
        fipe_ano_codigo: ano, fipe_valor: v.valor, fipe_mes_referencia: v.mesReferencia, fipe_codigo: v.codigoFipe,
        marca: v.marca, modelo: v.modelo, ano_modelo: v.anoModelo, combustivel: v.combustivel,
      })
    } catch (err) {
      setErroValor(err instanceof Error ? err.message : 'Falha ao consultar a FIPE')
    } finally {
      setBuscandoValor(false)
    }
  }

  if (readOnly) {
    return (
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="col-span-2"><dt className="text-gray-500">Veículo</dt><dd className="font-medium">{[e.marca, e.modelo, e.ano_modelo, e.combustivel].filter(Boolean).join(' · ') || '—'}</dd></div>
        <div><dt className="text-gray-500">FIPE</dt><dd className="font-medium">{e.fipe_valor != null ? formatCurrency(e.fipe_valor) : '—'} <span className="text-xs text-gray-500">{e.fipe_mes_referencia}</span></dd></div>
        <div><dt className="text-gray-500">Placa</dt><dd className="font-medium">{e.placa || '—'}</dd></div>
        <div><dt className="text-gray-500">KM</dt><dd className="font-medium">{e.km != null ? e.km.toLocaleString('pt-BR') : '—'}</dd></div>
        <div><dt className="text-gray-500">Cor</dt><dd className="font-medium">{e.cor || '—'}</dd></div>
        {e.observacoes && <div className="col-span-2"><dt className="text-gray-500">Observações</dt><dd className="whitespace-pre-wrap">{e.observacoes}</dd></div>}
      </dl>
    )
  }

  return (
    <div className="space-y-3">
      <div>
        <label className="text-xs font-medium text-gray-600">Marca</label>
        <select className={input} value={e.fipe_marca_codigo ?? ''} disabled={marcas.isLoading}
          onChange={(ev) => {
            const nome = marcas.data?.find((m) => m.code === ev.target.value)?.name ?? null
            onChange({ fipe_marca_codigo: ev.target.value || null, marca: nome, fipe_modelo_codigo: null, modelo: null, fipe_ano_codigo: null, ...limparFipe })
          }}>
          <option value="">{marcas.isLoading ? 'Carregando…' : 'Selecione'}</option>
          {marcas.data?.map((m) => <option key={m.code} value={m.code}>{m.name}</option>)}
        </select>
        {marcas.isError && <QueryError onRetry={() => marcas.refetch()} />}
      </div>
      <div>
        <label className="text-xs font-medium text-gray-600">Modelo</label>
        <select className={input} value={e.fipe_modelo_codigo ?? ''} disabled={!e.fipe_marca_codigo || modelos.isLoading}
          onChange={(ev) => {
            const nome = modelos.data?.find((m) => m.code === ev.target.value)?.name ?? null
            onChange({ fipe_modelo_codigo: ev.target.value || null, modelo: nome, fipe_ano_codigo: null, ...limparFipe })
          }}>
          <option value="">{modelos.isLoading ? 'Carregando…' : 'Selecione'}</option>
          {modelos.data?.map((m) => <option key={m.code} value={m.code}>{m.name}</option>)}
        </select>
        {modelos.isError && <QueryError onRetry={() => modelos.refetch()} />}
      </div>
      <div>
        <label className="text-xs font-medium text-gray-600">Ano</label>
        <select className={input} value={e.fipe_ano_codigo ?? ''} disabled={!e.fipe_modelo_codigo || anos.isLoading}
          onChange={(ev) => escolherAno(ev.target.value)}>
          <option value="">{anos.isLoading ? 'Carregando…' : 'Selecione'}</option>
          {anos.data?.map((a) => <option key={a.code} value={a.code}>{a.name}</option>)}
        </select>
        {anos.isError && <QueryError onRetry={() => anos.refetch()} />}
      </div>
      <div className="rounded-lg bg-gray-50 px-3 py-2 text-sm">
        {buscandoValor ? 'Consultando FIPE…'
          : erroValor ? <span className="text-red-600">{erroValor} <button type="button" className="underline" onClick={() => e.fipe_ano_codigo && escolherAno(e.fipe_ano_codigo)}>Tentar novamente</button></span>
          : e.fipe_valor != null ? <>FIPE: <strong>{formatCurrency(e.fipe_valor)}</strong> <span className="text-xs text-gray-500">({e.fipe_mes_referencia})</span></>
          : <span className="text-gray-500">Selecione marca, modelo e ano para ver o valor FIPE</span>}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-medium text-gray-600">Placa</label>
          <input className={`${input} uppercase`} maxLength={8} value={e.placa ?? ''}
            onChange={(ev) => onChange({ placa: ev.target.value.toUpperCase() || null })} />
        </div>
        <div>
          <label className="text-xs font-medium text-gray-600">KM</label>
          <input className={input} inputMode="numeric" value={e.km != null ? e.km.toLocaleString('pt-BR') : ''}
            onChange={(ev) => {
              const digits = ev.target.value.replace(/\D/g, '')
              onChange({ km: digits ? Number(digits) : null })
            }} />
        </div>
        <div className="col-span-2">
          <label className="text-xs font-medium text-gray-600">Cor</label>
          <input className={input} value={e.cor ?? ''} onChange={(ev) => onChange({ cor: ev.target.value || null })} />
        </div>
        <div className="col-span-2">
          <label className="text-xs font-medium text-gray-600">Observações</label>
          <textarea className={input} rows={3} value={e.observacoes ?? ''} onChange={(ev) => onChange({ observacoes: ev.target.value || null })} />
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 3: Bloco Fotos**

`src/components/avaliacoes/EvaluationPhotos.tsx`:
```tsx
import { useRef, useState } from 'react'
import { DndContext, closestCenter, PointerSensor, TouchSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, rectSortingStrategy, useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CameraIcon, TrashIcon, ArrowPathIcon } from '@heroicons/react/24/outline'
import { evaluationService } from '../../services/evaluationService'
import type { EvaluationPhoto, VehicleEvaluation } from '../../types/evaluation'

interface Props {
  evaluation: VehicleEvaluation
  photos: EvaluationPhoto[]
  readOnly: boolean
  onChanged: () => void
}

interface Failed { key: string; file: File }

function Thumb({ photo, readOnly, onRemove }: { photo: EvaluationPhoto; readOnly: boolean; onRemove: () => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: photo.id, disabled: readOnly })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className="relative aspect-[4/3] rounded-lg overflow-hidden bg-gray-100" {...attributes} {...listeners}>
      <a href={photo.url} target="_blank" rel="noreferrer"><img src={photo.url} alt="" className="w-full h-full object-cover" /></a>
      {!readOnly && (
        <button type="button" onClick={onRemove} onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-1 right-1 p-1.5 rounded-full bg-black/60 text-white" title="Remover">
          <TrashIcon className="w-4 h-4" />
        </button>
      )}
    </div>
  )
}

export function EvaluationPhotos({ evaluation, photos, readOnly, onChanged }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [enviando, setEnviando] = useState(0)
  const [falhas, setFalhas] = useState<Failed[]>([])
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }), useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 5 } }))

  const enviar = async (files: File[]) => {
    setEnviando((n) => n + files.length)
    let ordem = photos.length
    for (const file of files) {
      try {
        await evaluationService.uploadPhoto(evaluation, file, ordem++)
      } catch {
        setFalhas((f) => [...f, { key: crypto.randomUUID(), file }])
      } finally {
        setEnviando((n) => n - 1)
      }
    }
    onChanged()
  }

  const tentarDeNovo = async (falha: Failed) => {
    setFalhas((f) => f.filter((x) => x.key !== falha.key))
    await enviar([falha.file])
  }

  const onDragEnd = async ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = photos.findIndex((p) => p.id === active.id)
    const to = photos.findIndex((p) => p.id === over.id)
    await evaluationService.reorderPhotos(arrayMove(photos, from, to))
    onChanged()
  }

  return (
    <div className="space-y-3">
      {!readOnly && (
        <>
          <input ref={inputRef} type="file" accept="image/*" capture="environment" multiple className="hidden"
            onChange={(e) => { const files = Array.from(e.target.files ?? []); e.target.value = ''; if (files.length) enviar(files) }} />
          <button type="button" onClick={() => inputRef.current?.click()}
            className="w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-orange-300 py-4 text-orange-700 font-medium">
            <CameraIcon className="w-5 h-5" /> Tirar / adicionar fotos
          </button>
        </>
      )}
      {enviando > 0 && <p className="text-xs text-gray-500">Enviando {enviando} foto(s)…</p>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={photos.map((p) => p.id)} strategy={rectSortingStrategy}>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {photos.map((p) => (
              <Thumb key={p.id} photo={p} readOnly={readOnly}
                onRemove={async () => { await evaluationService.removePhoto(p); onChanged() }} />
            ))}
            {falhas.map((f) => (
              <button key={f.key} type="button" onClick={() => tentarDeNovo(f)}
                className="aspect-[4/3] rounded-lg border-2 border-red-300 bg-red-50 text-red-700 text-xs flex flex-col items-center justify-center gap-1">
                <ArrowPathIcon className="w-5 h-5" /> Falhou · tentar de novo
              </button>
            ))}
          </div>
        </SortableContext>
      </DndContext>
      {photos.length === 0 && readOnly && <p className="text-sm text-gray-500">Sem fotos.</p>}
    </div>
  )
}
```

- [ ] **Step 4: Bloco Checklist**

`src/components/avaliacoes/EvaluationChecklist.tsx`:
```tsx
import type { ChecklistEstado, EvaluationChecklistAnswer } from '../../types/evaluation'

interface Props {
  items: EvaluationChecklistAnswer[]
  readOnly: boolean
  onChange: (id: string, estado: ChecklistEstado | null, observacao: string | null) => void
}

const OPCOES: { value: ChecklistEstado; label: string; on: string }[] = [
  { value: 'ok', label: 'OK', on: 'bg-green-600 text-white border-green-600' },
  { value: 'avaria', label: 'Avaria', on: 'bg-amber-500 text-white border-amber-500' },
  { value: 'reparar', label: 'Reparar', on: 'bg-red-600 text-white border-red-600' },
]

export function EvaluationChecklist({ items, readOnly, onChange }: Props) {
  const categorias = [...new Set(items.map((i) => i.categoria))]
  if (items.length === 0) return <p className="text-sm text-gray-500">Checklist vazio.</p>
  return (
    <div className="space-y-4">
      {categorias.map((cat) => (
        <div key={cat}>
          <h4 className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">{cat}</h4>
          <div className="space-y-2">
            {items.filter((i) => i.categoria === cat).map((item) => (
              <div key={item.id} className="rounded-lg border border-gray-200 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gray-800">{item.item_nome}</span>
                  <div className="flex gap-1">
                    {OPCOES.map((o) => (
                      <button key={o.value} type="button" disabled={readOnly}
                        onClick={() => onChange(item.id, item.estado === o.value ? null : o.value, item.observacao)}
                        className={`px-3 py-2 text-xs font-semibold rounded-lg border min-w-[64px] ${item.estado === o.value ? o.on : 'bg-white text-gray-600 border-gray-300'} disabled:opacity-80`}>
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
                {(item.estado === 'avaria' || item.estado === 'reparar' || item.observacao) && (
                  readOnly
                    ? item.observacao && <p className="mt-1.5 text-xs text-gray-600">{item.observacao}</p>
                    : <input className="mt-2 w-full rounded-md border border-gray-300 px-2 py-1.5 text-xs" placeholder="Observação (opcional)"
                        defaultValue={item.observacao ?? ''}
                        onBlur={(e) => { const v = e.target.value.trim() || null; if (v !== item.observacao) onChange(item.id, item.estado, v) }} />
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
```

- [ ] **Step 5: Bloco Reparos**

`src/components/avaliacoes/EvaluationRepairs.tsx`:
```tsx
import { PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { evaluationService } from '../../services/evaluationService'
import type { EvaluationRepair, VehicleEvaluation } from '../../types/evaluation'
import { totalReparos } from '../../utils/evaluationCalc'
import { formatCurrency } from '../../utils/validation'

interface Props {
  evaluation: VehicleEvaluation
  repairs: EvaluationRepair[]
  readOnly: boolean
  onChanged: () => void
}

const parseReais = (s: string) => Number(s.replace(/\./g, '').replace(',', '.').replace(/[^\d.]/g, '')) || 0

export function EvaluationRepairs({ evaluation, repairs, readOnly, onChanged }: Props) {
  return (
    <div className="space-y-2">
      {repairs.map((r) => (
        <div key={r.id} className="flex gap-2 items-center">
          {readOnly ? (
            <>
              <span className="flex-1 text-sm">{r.descricao}</span>
              <span className="text-sm font-medium">{formatCurrency(r.custo)}</span>
            </>
          ) : (
            <>
              <input className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm" defaultValue={r.descricao} placeholder="Descrição"
                onBlur={async (e) => { if (e.target.value !== r.descricao) { await evaluationService.updateRepair(r.id, { descricao: e.target.value }); onChanged() } }} />
              <input className="w-28 rounded-lg border border-gray-300 px-3 py-2 text-sm text-right" inputMode="decimal"
                defaultValue={r.custo ? r.custo.toLocaleString('pt-BR', { minimumFractionDigits: 2 }) : ''} placeholder="R$"
                onBlur={async (e) => { const v = parseReais(e.target.value); if (v !== r.custo) { await evaluationService.updateRepair(r.id, { custo: v }); onChanged() } }} />
              <button type="button" className="p-2 text-gray-400 hover:text-red-600" title="Remover"
                onClick={async () => { await evaluationService.removeRepair(r.id); onChanged() }}>
                <TrashIcon className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      ))}
      {!readOnly && (
        <button type="button" className="flex items-center gap-1 text-sm font-medium text-orange-700"
          onClick={async () => { await evaluationService.addRepair(evaluation, '', 0, repairs.length); onChanged() }}>
          <PlusIcon className="w-4 h-4" /> Adicionar reparo
        </button>
      )}
      {repairs.length === 0 && readOnly && <p className="text-sm text-gray-500">Nenhum reparo previsto.</p>}
      {repairs.length > 0 && (
        <div className="flex justify-between border-t pt-2 text-sm font-semibold">
          <span>Total de reparos</span><span>{formatCurrency(totalReparos(repairs))}</span>
        </div>
      )}
    </div>
  )
}
```

- [ ] **Step 6: Bloco Resumo de valor**

`src/components/avaliacoes/EvaluationValueSummary.tsx`:
```tsx
import type { EvaluationRepair, VehicleEvaluation } from '../../types/evaluation'
import { percentualFipe, totalReparos, valorReferencia } from '../../utils/evaluationCalc'
import { formatCurrency } from '../../utils/validation'

interface Props {
  evaluation: VehicleEvaluation
  repairs: EvaluationRepair[]
  readOnly: boolean
  onChange: (valorProposto: number | null) => void
}

const fmt = (v: number | null) => (v == null ? '—' : formatCurrency(v))

export function EvaluationValueSummary({ evaluation: e, repairs, readOnly, onChange }: Props) {
  const ref = valorReferencia(e.fipe_valor, repairs)
  const pct = percentualFipe(e.valor_proposto, e.fipe_valor)
  return (
    <div className="grid sm:grid-cols-2 gap-3">
      <div className="rounded-lg bg-gray-50 p-3 text-sm space-y-1">
        <div className="flex justify-between"><span>FIPE</span><span>{fmt(e.fipe_valor)}</span></div>
        <div className="flex justify-between text-red-600"><span>− Reparos</span><span>{fmt(totalReparos(repairs))}</span></div>
        <div className="flex justify-between font-semibold border-t pt-1"><span>= Referência</span><span>{fmt(ref)}</span></div>
      </div>
      <div className="rounded-lg border-2 border-orange-200 p-3">
        <label className="text-xs font-medium text-gray-600">Valor proposto</label>
        {readOnly ? (
          <p className="text-xl font-bold">{fmt(e.valor_proposto)}</p>
        ) : (
          <input className="w-full text-xl font-bold border-0 border-b border-gray-300 focus:ring-0 px-0" inputMode="numeric"
            value={e.valor_proposto != null ? e.valor_proposto.toLocaleString('pt-BR') : ''} placeholder="R$ 0"
            onChange={(ev) => { const d = ev.target.value.replace(/\D/g, ''); onChange(d ? Number(d) : null) }} />
        )}
        {pct != null && <p className="text-xs text-gray-500 mt-1">{pct.toLocaleString('pt-BR')}% da FIPE</p>}
        {e.valor_aprovado != null && (
          <p className="mt-2 text-sm text-green-700 font-semibold">
            Aprovado: {formatCurrency(e.valor_aprovado)} ({percentualFipe(e.valor_aprovado, e.fipe_valor)?.toLocaleString('pt-BR') ?? '—'}% da FIPE)
          </p>
        )}
      </div>
    </div>
  )
}
```

- [ ] **Step 7: Rodapé por status/papel**

`src/components/avaliacoes/EvaluationFooter.tsx`:
```tsx
import { useState } from 'react'
import type { EvaluationDetail } from '../../types/evaluation'
import { validarEnvio } from '../../utils/evaluationCalc'

interface Props {
  detail: EvaluationDetail
  isAutor: boolean
  isAdmin: boolean
  saveState: 'idle' | 'saving' | 'saved' | 'error'
  busy: boolean
  onSubmit: () => void
  onDelete: () => void
  onApprove: (valor: number) => void
  onReject: (motivo: string) => void
  onDuplicate: () => void
}

const btn = 'px-4 py-2.5 rounded-lg text-sm font-semibold disabled:opacity-50'

export function EvaluationFooter({ detail, isAutor, isAdmin, saveState, busy, onSubmit, onDelete, onApprove, onReject, onDuplicate }: Props) {
  const e = detail.evaluation
  const [valor, setValor] = useState<number | null>(e.valor_proposto)
  const [recusando, setRecusando] = useState(false)
  const [motivo, setMotivo] = useState('')

  if (e.status === 'rascunho' && isAutor) {
    const pendencias = validarEnvio({ fipeValor: e.fipe_valor, km: e.km, valorProposto: e.valor_proposto, fotos: detail.photos.length })
    return (
      <div className="space-y-2">
        {pendencias.length > 0 && <p className="text-xs text-amber-700">Para enviar: {pendencias.join(' · ')}</p>}
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500 mr-auto">
            {saveState === 'saving' ? 'Salvando…' : saveState === 'saved' ? 'Salvo' : saveState === 'error' ? 'Erro ao salvar' : ''}
          </span>
          <button type="button" className={`${btn} text-red-600`} disabled={busy} onClick={onDelete}>Excluir</button>
          <button type="button" className={`${btn} bg-orange-600 text-white`} disabled={busy || pendencias.length > 0 || saveState === 'saving'} onClick={onSubmit}>
            Enviar para aprovação
          </button>
        </div>
      </div>
    )
  }

  if (e.status === 'aguardando_aprovacao' && isAdmin) {
    if (recusando) {
      return (
        <div className="space-y-2">
          <textarea className="w-full rounded-lg border border-gray-300 p-2 text-sm" rows={2} placeholder="Motivo da recusa" value={motivo} onChange={(ev) => setMotivo(ev.target.value)} />
          <div className="flex justify-end gap-2">
            <button type="button" className={`${btn} text-gray-600`} onClick={() => setRecusando(false)}>Cancelar</button>
            <button type="button" className={`${btn} bg-red-600 text-white`} disabled={busy || !motivo.trim()} onClick={() => onReject(motivo.trim())}>Confirmar recusa</button>
          </div>
        </div>
      )
    }
    return (
      <div className="flex flex-wrap items-end gap-2">
        <div className="mr-auto">
          <label className="text-xs text-gray-600">Valor aprovado</label>
          <input className="block w-40 rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold" inputMode="numeric"
            value={valor != null ? valor.toLocaleString('pt-BR') : ''}
            onChange={(ev) => { const d = ev.target.value.replace(/\D/g, ''); setValor(d ? Number(d) : null) }} />
        </div>
        <button type="button" className={`${btn} border border-red-300 text-red-700`} disabled={busy} onClick={() => setRecusando(true)}>Recusar</button>
        <button type="button" className={`${btn} bg-green-600 text-white`} disabled={busy || !valor} onClick={() => valor && onApprove(valor)}>Aprovar</button>
      </div>
    )
  }

  if (e.status === 'recusada') {
    return (
      <div className="flex justify-end">
        <button type="button" className={`${btn} bg-orange-600 text-white`} disabled={busy} onClick={onDuplicate}>Duplicar e refazer</button>
      </div>
    )
  }

  return null
}
```

- [ ] **Step 8: Modal com autosave**

`src/components/avaliacoes/EvaluationModal.tsx`:
```tsx
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { Link } from 'react-router-dom'
import { useAuthContext } from '../../contexts/AuthContext'
import { useToastContext } from '../../contexts/ToastContext'
import { useEvaluationActions, useEvaluationDetail } from '../../hooks/useEvaluations'
import { evaluationService } from '../../services/evaluationService'
import type { EvaluationDraftFields, VehicleEvaluation } from '../../types/evaluation'
import { EvaluationStatusBadge } from './EvaluationStatusBadge'
import { FipeVehicleFields } from './FipeVehicleFields'
import { EvaluationPhotos } from './EvaluationPhotos'
import { EvaluationChecklist } from './EvaluationChecklist'
import { EvaluationRepairs } from './EvaluationRepairs'
import { EvaluationValueSummary } from './EvaluationValueSummary'
import { EvaluationFooter } from './EvaluationFooter'

interface Props {
  evaluationId: string | null
  onClose: () => void
  onOpenEvaluation: (id: string) => void
}

function Block({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-900"><span className="text-orange-600 mr-1">{n}.</span>{title}</h3>
      {children}
    </section>
  )
}

export function EvaluationModal({ evaluationId, onClose, onOpenEvaluation }: Props) {
  const { profile, isAdmin } = useAuthContext()
  const toast = useToastContext()
  const { data: detail, isLoading, refetch } = useEvaluationDetail(evaluationId ?? undefined)
  const { invalidate } = useEvaluationActions()
  const [draft, setDraft] = useState<VehicleEvaluation | null>(null)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [busy, setBusy] = useState(false)
  const pending = useRef<EvaluationDraftFields>({})
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Sincroniza o rascunho local quando a avaliação carregada muda (troca de id ou após refetch sem edição pendente).
  useEffect(() => {
    if (detail && Object.keys(pending.current).length === 0) setDraft(detail.evaluation)
  }, [detail])

  const flush = async () => {
    if (!draft || Object.keys(pending.current).length === 0) return
    const fields = pending.current
    pending.current = {}
    setSaveState('saving')
    try {
      await evaluationService.updateDraft(draft.id, fields)
      setSaveState('saved')
      invalidate()
    } catch {
      pending.current = { ...fields, ...pending.current }
      setSaveState('error')
    }
  }

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current) }, [])

  if (!evaluationId) return null

  const close = async () => {
    if (timer.current) clearTimeout(timer.current)
    await flush()
    onClose()
  }

  const e = draft
  const isAutor = !!e && e.created_by === profile?.uuid
  const editable = !!e && e.status === 'rascunho' && isAutor

  const change = (fields: EvaluationDraftFields) => {
    setDraft((d) => (d ? { ...d, ...fields } : d))
    pending.current = { ...pending.current, ...fields }
    setSaveState('saving')
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(flush, 1000)
  }

  const reload = async () => { await refetch(); invalidate() }

  const run = async (fn: () => Promise<void>, ok: string) => {
    setBusy(true)
    try {
      if (timer.current) clearTimeout(timer.current)
      await flush()
      await fn()
      toast.showSuccess(ok)
      await invalidate(evaluationId)
      await refetch()
    } catch (err) {
      toast.showError('Erro', err instanceof Error ? err.message : 'Falha na operação')
    } finally {
      setBusy(false)
    }
  }

  return (
    // z acima do LeadDetailModal (z-[9999]), pois abre por cima dele.
    <div className="fixed inset-0 z-[10000] bg-black/50 flex sm:items-center sm:justify-center">
      <div className="bg-white w-full h-full sm:h-[92vh] sm:max-w-2xl sm:rounded-2xl flex flex-col overflow-hidden">
        <header className="flex items-center gap-2 px-4 py-3 border-b">
          <div className="min-w-0 mr-auto">
            <h2 className="font-semibold text-gray-900 truncate">
              {e ? [e.modelo, e.ano_modelo].filter(Boolean).join(' ') || 'Nova avaliação' : 'Avaliação'}
            </h2>
            {detail && (
              <p className="text-xs text-gray-500 truncate">
                <Link to={`/leads/${detail.evaluation.lead_id}`} className="underline">Ver lead</Link>
                {detail.autorNome && ` · por ${detail.autorNome}`}
                {detail.decisorNome && ` · decidido por ${detail.decisorNome}`}
              </p>
            )}
          </div>
          {e && <EvaluationStatusBadge status={e.status} />}
          <button type="button" onClick={close} className="p-2 text-gray-500"><XMarkIcon className="w-5 h-5" /></button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
          {isLoading || !e || !detail ? (
            <p className="text-sm text-gray-500">Carregando…</p>
          ) : (
            <>
              {e.status === 'recusada' && e.motivo_recusa && (
                <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
                  <strong>Recusada:</strong> {e.motivo_recusa}
                </div>
              )}
              <Block n={1} title="Veículo"><FipeVehicleFields evaluation={e} readOnly={!editable} onChange={change} /></Block>
              <Block n={2} title="Fotos"><EvaluationPhotos evaluation={e} photos={detail.photos} readOnly={!editable} onChanged={reload} /></Block>
              <Block n={3} title="Checklist">
                <EvaluationChecklist items={detail.checklist} readOnly={!editable}
                  onChange={async (id, estado, obs) => {
                    try { await evaluationService.setChecklistAnswer(id, estado, obs); await refetch() }
                    catch (err) { toast.showError('Erro', err instanceof Error ? err.message : 'Falha ao salvar') }
                  }} />
              </Block>
              <Block n={4} title="Reparos"><EvaluationRepairs evaluation={e} repairs={detail.repairs} readOnly={!editable} onChanged={reload} /></Block>
              <Block n={5} title="Valor"><EvaluationValueSummary evaluation={e} repairs={detail.repairs} readOnly={!editable} onChange={(v) => change({ valor_proposto: v })} /></Block>
            </>
          )}
        </div>

        {detail && e && (
          <footer className="border-t px-4 py-3">
            <EvaluationFooter
              detail={{ ...detail, evaluation: e }}
              isAutor={isAutor}
              isAdmin={isAdmin}
              saveState={saveState}
              busy={busy}
              onSubmit={() => run(() => evaluationService.submit(e.id), 'Avaliação enviada para aprovação')}
              onDelete={async () => {
                if (!window.confirm('Excluir este rascunho?')) return
                await run(() => evaluationService.remove(e.id), 'Rascunho excluído')
                onClose()
              }}
              onApprove={(valor) => run(() => evaluationService.approve(e.id, valor), 'Avaliação aprovada')}
              onReject={(motivo) => run(() => evaluationService.reject(e.id, motivo), 'Avaliação recusada')}
              onDuplicate={async () => {
                setBusy(true)
                try {
                  const novo = await evaluationService.duplicate(e.id)
                  await invalidate()
                  onOpenEvaluation(novo)
                } catch (err) {
                  toast.showError('Erro', err instanceof Error ? err.message : 'Falha ao duplicar')
                } finally {
                  setBusy(false)
                }
              }}
            />
          </footer>
        )}
      </div>
    </div>
  )
}
```

Observação: `useAuthContext` expõe `isAdmin` (ver `src/contexts/AuthContext.tsx:59`). Se `useToastContext().showSuccess` tiver assinatura `(title, message?)`, as chamadas acima já estão compatíveis.

- [ ] **Step 9: Typecheck e lint**

Run: `npx tsc -b && npx eslint src/components/avaliacoes`
Expected: sem erros.

- [ ] **Step 10: Commit**

```bash
git add src/components/avaliacoes
git commit -m "feat(avaliacoes): modal da avaliação com FIPE, fotos, checklist, reparos e aprovação"
```

---

### Task 7: Seção "Avaliação de troca" no detalhe do lead

**Files:**
- Create: `src/components/leads/detail-modal/LeadEvaluationsCard.tsx`
- Modify: `src/components/leads/LeadDetailModal.tsx` (lista `sections` ~linha 69–107 e `renderSection` ~linha 120)

**Interfaces:**
- Consumes: `useLeadEvaluations`, `useEvaluationActions` (Task 5), `evaluationService.create`, `EvaluationModal`, `EvaluationStatusBadge` (Task 6), `SectionCard` (existente), `useIsLojaVeiculo` (existente).
- Produces: `<LeadEvaluationsCard leadId={string} />`

- [ ] **Step 1: Card**

`src/components/leads/detail-modal/LeadEvaluationsCard.tsx`:
```tsx
import { useState } from 'react'
import { PlusIcon, TruckIcon } from '@heroicons/react/24/outline'
import { SectionCard } from './SectionCard'
import { useEvaluationActions, useLeadEvaluations } from '../../../hooks/useEvaluations'
import { evaluationService } from '../../../services/evaluationService'
import { EvaluationModal } from '../../avaliacoes/EvaluationModal'
import { EvaluationStatusBadge } from '../../avaliacoes/EvaluationStatusBadge'
import { useToastContext } from '../../../contexts/ToastContext'
import { formatCurrency } from '../../../utils/validation'

export function LeadEvaluationsCard({ leadId }: { leadId: string }) {
  const { data: items = [], isLoading } = useLeadEvaluations(leadId)
  const { invalidate } = useEvaluationActions()
  const toast = useToastContext()
  const [openId, setOpenId] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  const nova = async () => {
    setCreating(true)
    try {
      const id = await evaluationService.create(leadId)
      await invalidate()
      setOpenId(id)
    } catch (err) {
      toast.showError('Erro', err instanceof Error ? err.message : 'Falha ao criar avaliação')
    } finally {
      setCreating(false)
    }
  }

  return (
    <SectionCard title="Avaliação de troca" theme="amber" icon={TruckIcon}
      headerRight={
        <button type="button" onClick={nova} disabled={creating}
          className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 disabled:opacity-50">
          <PlusIcon className="w-4 h-4" /> Nova avaliação
        </button>
      }>
      {isLoading ? (
        <p className="text-sm text-gray-500">Carregando…</p>
      ) : items.length === 0 ? (
        <div className="text-center py-6">
          <p className="text-sm text-gray-500 mb-3">Nenhum veículo de troca avaliado.</p>
          <button type="button" onClick={nova} disabled={creating}
            className="px-4 py-2 rounded-lg bg-amber-500 text-white text-sm font-semibold disabled:opacity-50">
            Nova avaliação
          </button>
        </div>
      ) : (
        <ul className="divide-y">
          {items.map((it) => (
            <li key={it.id}>
              <button type="button" onClick={() => setOpenId(it.id)} className="w-full flex items-center gap-3 py-2.5 text-left">
                <div className="w-14 h-10 rounded-md bg-gray-100 overflow-hidden flex-shrink-0">
                  {it.capa_url && <img src={it.capa_url} alt="" className="w-full h-full object-cover" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">
                    {[it.modelo, it.ano_modelo].filter(Boolean).join(' ') || 'Sem veículo'}
                    {it.km != null && <span className="text-gray-500"> · {it.km.toLocaleString('pt-BR')} km</span>}
                  </p>
                  <p className="text-xs text-gray-500 truncate">
                    FIPE {it.fipe_valor != null ? formatCurrency(it.fipe_valor) : '—'}
                    {' · '}
                    {it.valor_aprovado != null ? `Aprovado ${formatCurrency(it.valor_aprovado)}` : `Proposto ${it.valor_proposto != null ? formatCurrency(it.valor_proposto) : '—'}`}
                  </p>
                  {it.status === 'recusada' && it.motivo_recusa && <p className="text-xs text-red-600 truncate">{it.motivo_recusa}</p>}
                </div>
                <EvaluationStatusBadge status={it.status} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <EvaluationModal evaluationId={openId} onClose={() => setOpenId(null)} onOpenEvaluation={setOpenId} />
    </SectionCard>
  )
}
```

- [ ] **Step 2: Integrar no `LeadDetailModal`**

Em `src/components/leads/LeadDetailModal.tsx`:
- Importar: `import { LeadEvaluationsCard } from './detail-modal/LeadEvaluationsCard'` e adicionar `TruckIcon` ao import de `@heroicons/react/24/outline` já existente.
- Logo após o bloco `if (isLojaVeiculo) { sections.push({ id: 'procura', ... }) }`, adicionar:
```tsx
  if (isLojaVeiculo) {
    sections.push({ id: 'avaliacoes', label: 'Avaliação de troca', icon: TruckIcon, theme: 'amber' })
  }
```
- Em `renderSection()`, antes de `case 'interactions':`, adicionar:
```tsx
      case 'avaliacoes':
        return <LeadEvaluationsCard leadId={currentLead.id} />
```

- [ ] **Step 3: Typecheck**

Run: `npx tsc -b`
Expected: sem erros.

- [ ] **Step 4: Verificar no navegador**

Com o dev server, logado como vendedor numa loja de veículos (usuário de teste combinado com o usuário): abrir um lead de teste → balão "Avaliação de troca" aparece → "Nova avaliação" abre o modal com checklist preenchido → escolher marca/modelo/ano (valor FIPE aparece) → km, valor proposto, 1 foto → "Salvo" aparece → "Enviar para aprovação" habilita e envia → o card mostra selo "Aguardando". `read_console_messages` sem erros. Excluir o que for de teste ao final (rascunhos pelo botão Excluir; enviadas, pedir ao usuário se pode apagar via SQL).

- [ ] **Step 5: Commit**

```bash
git add src/components/leads/detail-modal/LeadEvaluationsCard.tsx src/components/leads/LeadDetailModal.tsx
git commit -m "feat(avaliacoes): seção de avaliação de troca no detalhe do lead"
```

---

### Task 8: Página "Avaliações", rota e menu com contador

**Files:**
- Create: `src/pages/AvaliacoesPage.tsx`
- Modify: `src/routes/index.tsx` (lazy import + rota após `/estoque`)
- Modify: `src/components/layout/MainLayout.tsx` (item de menu + badge)

**Interfaces:**
- Consumes: `useEvaluationList`, `usePendingEvaluationsCount` (Task 5), `EvaluationModal`, `EvaluationStatusBadge` (Task 6), `MainLayout`, `useAuthContext()` → `{ isAdmin }`.
- Produces: rota `/avaliacoes` (aceita `?id=<evaluation_id>` para abrir direto — usado pelas notificações).

- [ ] **Step 1: Página**

`src/pages/AvaliacoesPage.tsx`:
```tsx
import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import { MainLayout } from '../components/layout/MainLayout'
import { useAuthContext } from '../contexts/AuthContext'
import { useEvaluationList } from '../hooks/useEvaluations'
import { EvaluationModal } from '../components/avaliacoes/EvaluationModal'
import { EvaluationStatusBadge } from '../components/avaliacoes/EvaluationStatusBadge'
import type { EvaluationListFilters, EvaluationStatus } from '../types/evaluation'
import { formatCurrency } from '../utils/validation'
import { supabase } from '../services/supabaseClient'

const ABAS: { id: EvaluationStatus | 'todas'; label: string }[] = [
  { id: 'aguardando_aprovacao', label: 'Aguardando aprovação' },
  { id: 'aprovada', label: 'Aprovadas' },
  { id: 'recusada', label: 'Recusadas' },
  { id: 'rascunho', label: 'Rascunhos' },
  { id: 'todas', label: 'Todas' },
]

const money = (v: number | null) => (v == null ? '—' : formatCurrency(v))

export default function AvaliacoesPage() {
  const { isAdmin } = useAuthContext()
  const [params, setParams] = useSearchParams()
  const [aba, setAba] = useState<EvaluationStatus | 'todas'>(isAdmin ? 'aguardando_aprovacao' : 'todas')
  const [busca, setBusca] = useState('')
  const [autorId, setAutorId] = useState('')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')
  const [vendedores, setVendedores] = useState<{ uuid: string; full_name: string }[]>([])
  const openId = params.get('id')

  useEffect(() => {
    supabase.from('profiles').select('uuid, full_name').order('full_name')
      .then(({ data }) => setVendedores((data ?? []) as { uuid: string; full_name: string }[]))
  }, [])

  const filters: EvaluationListFilters = useMemo(() => ({
    status: aba === 'todas' ? undefined : aba,
    busca: busca || undefined,
    autorId: autorId || undefined,
    dataInicio: dataInicio || undefined,
    dataFim: dataFim || undefined,
  }), [aba, busca, autorId, dataInicio, dataFim])

  const { data: items = [], isLoading } = useEvaluationList(filters)

  const abrir = (id: string | null) => {
    const next = new URLSearchParams(params)
    if (id) next.set('id', id); else next.delete('id')
    setParams(next, { replace: true })
  }

  const field = 'rounded-lg border border-gray-300 px-3 py-2 text-sm'

  return (
    <MainLayout>
      <div className="p-4 sm:p-6 space-y-4">
        <h1 className="text-xl font-bold text-gray-900">Avaliações de troca</h1>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {ABAS.map((a) => (
            <button key={a.id} type="button" onClick={() => setAba(a.id)}
              className={`whitespace-nowrap px-3 py-1.5 rounded-full text-sm font-medium ${aba === a.id ? 'bg-orange-600 text-white' : 'bg-white border text-gray-700'}`}>
              {a.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <input className={`${field} flex-1 min-w-[200px]`} placeholder="Buscar placa, modelo ou cliente" value={busca} onChange={(e) => setBusca(e.target.value)} />
          <select className={field} value={autorId} onChange={(e) => setAutorId(e.target.value)}>
            <option value="">Todos os vendedores</option>
            {vendedores.map((v) => <option key={v.uuid} value={v.uuid}>{v.full_name}</option>)}
          </select>
          <input type="date" className={field} value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
          <input type="date" className={field} value={dataFim} onChange={(e) => setDataFim(e.target.value)} />
        </div>

        {isLoading ? (
          <p className="text-sm text-gray-500">Carregando…</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-gray-500 py-10 text-center">Nenhuma avaliação encontrada.</p>
        ) : (
          <>
            {/* Desktop */}
            <div className="hidden md:block bg-white rounded-xl border overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-3 py-2">Cliente</th><th className="px-3 py-2">Veículo</th><th className="px-3 py-2">Vendedor</th>
                    <th className="px-3 py-2 text-right">FIPE</th><th className="px-3 py-2 text-right">Proposto</th><th className="px-3 py-2 text-right">Aprovado</th>
                    <th className="px-3 py-2">Status</th><th className="px-3 py-2">Aguardando</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {items.map((it) => (
                    <tr key={it.id} onClick={() => abrir(it.id)} className="hover:bg-orange-50/40 cursor-pointer">
                      <td className="px-3 py-2">
                        {it.lead ? <Link to={`/leads/${it.lead.id}`} onClick={(e) => e.stopPropagation()} className="text-orange-700 underline">{it.lead.name}</Link> : '—'}
                      </td>
                      <td className="px-3 py-2">{[it.modelo, it.ano_modelo].filter(Boolean).join(' ') || '—'}{it.placa && <span className="text-gray-500"> · {it.placa}</span>}</td>
                      <td className="px-3 py-2">{it.autor?.full_name ?? '—'}</td>
                      <td className="px-3 py-2 text-right">{money(it.fipe_valor)}</td>
                      <td className="px-3 py-2 text-right">{money(it.valor_proposto)}</td>
                      <td className="px-3 py-2 text-right">{money(it.valor_aprovado)}</td>
                      <td className="px-3 py-2"><EvaluationStatusBadge status={it.status} /></td>
                      <td className="px-3 py-2 text-gray-500">
                        {it.status === 'aguardando_aprovacao' && it.enviado_em ? formatDistanceToNow(new Date(it.enviado_em), { locale: ptBR }) : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Mobile */}
            <div className="md:hidden space-y-2">
              {items.map((it) => (
                <button key={it.id} type="button" onClick={() => abrir(it.id)} className="w-full bg-white rounded-xl border p-3 flex gap-3 text-left">
                  <div className="w-16 h-12 rounded-md bg-gray-100 overflow-hidden flex-shrink-0">
                    {it.capa_url && <img src={it.capa_url} alt="" className="w-full h-full object-cover" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-sm truncate">{[it.modelo, it.ano_modelo].filter(Boolean).join(' ') || 'Sem veículo'}</p>
                      <EvaluationStatusBadge status={it.status} />
                    </div>
                    <p className="text-xs text-gray-500 truncate">{it.lead?.name ?? '—'} · {it.autor?.full_name ?? '—'}</p>
                    <p className="text-xs text-gray-700">FIPE {money(it.fipe_valor)} · {it.valor_aprovado != null ? `Aprovado ${money(it.valor_aprovado)}` : `Proposto ${money(it.valor_proposto)}`}</p>
                  </div>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <EvaluationModal evaluationId={openId} onClose={() => abrir(null)} onOpenEvaluation={abrir} />
    </MainLayout>
  )
}
```

- [ ] **Step 2: Rota**

Em `src/routes/index.tsx`:
- Após `const EstoquePage = lazy(...)`: `const AvaliacoesPage = lazy(() => import('../pages/AvaliacoesPage'));`
- Logo após o bloco `<Route path="/estoque" ... />`:
```tsx
        <Route path="/avaliacoes" element={
          <ProtectedRoute>
            <PermissionRoute requiredNicho="loja_veiculo">
              <AvaliacoesPage />
            </PermissionRoute>
          </ProtectedRoute>
        } />
```

- [ ] **Step 3: Menu com contador para admin**

Em `src/components/layout/MainLayout.tsx`:
- Adicionar `ClipboardDocumentCheckIcon` ao import de `@heroicons/react/24/outline`.
- Na interface `NavigationItem`, adicionar `badgeKey?: 'avaliacoesPendentes';`.
- No array de navegação, logo após o item `Estoque`:
```ts
  {
    name: 'Avaliações',
    href: '/avaliacoes',
    icon: ClipboardDocumentCheckIcon,
    description: 'Avaliação de veículos de troca',
    requiredNicho: 'loja_veiculo',
    badgeKey: 'avaliacoesPendentes'
  },
```
- Dentro de `MainLayout`, após `usePermissionCheck()`:
```ts
  const { data: avaliacoesPendentes = 0 } = usePendingEvaluationsCount(isAdmin && empresaNicho === 'loja_veiculo');
```
  e importar `import { usePendingEvaluationsCount } from '../../hooks/useEvaluations';`.
- No JSX do botão do item (logo após o `<span ...>{item.name}</span>`), adicionar:
```tsx
                  {item.badgeKey === 'avaliacoesPendentes' && avaliacoesPendentes > 0 && (
                    <span className={`${isCollapsed ? 'absolute top-1 right-1' : 'ml-auto'} min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold leading-[18px] text-center`}>
                      {avaliacoesPendentes > 9 ? '9+' : avaliacoesPendentes}
                    </span>
                  )}
```

- [ ] **Step 4: Typecheck**

Run: `npx tsc -b`
Expected: sem erros.

- [ ] **Step 5: Verificar no navegador**

Logado como **admin** de teste: menu mostra "Avaliações" com contador da avaliação enviada na Task 7 → página abre na aba "Aguardando" → clicar abre o modal → "Aprovar" com valor alterado → toast, selo verde, contador zera. Abrir a notificação do sino (como vendedor) leva a `/avaliacoes?id=...` com o modal aberto. Em outra avaliação de teste: "Recusar" com motivo → vendedor vê "Duplicar e refazer" → abre novo rascunho já preenchido. Testar em `resize_window` preset `mobile` (lista em cards, modal em tela cheia) e voltar a `desktop`. `read_console_messages` sem erros. Screenshot da página como prova.

- [ ] **Step 6: Commit**

```bash
git add src/pages/AvaliacoesPage.tsx src/routes/index.tsx src/components/layout/MainLayout.tsx
git commit -m "feat(avaliacoes): página de avaliações com fila do admin e contador no menu"
```

---

### Task 9: Configuração do checklist no admin

**Files:**
- Create: `src/components/empresa/EvaluationChecklistTab.tsx`
- Modify: `src/components/empresa/EmpresaSidebar.tsx` (tipo `EmpresaTab` + item na seção "Leads")
- Modify: `src/pages/EmpresaAdminPage.tsx` (render da aba)

**Interfaces:**
- Consumes: `evaluationService.listChecklistItems/createChecklistItem/updateChecklistItem/reorderChecklistItems` (Task 5); DnD Kit.
- Produces: aba `evaluationChecklist` em `/admin?tab=evaluationChecklist`.

- [ ] **Step 1: Componente da aba**

`src/components/empresa/EvaluationChecklistTab.tsx`:
```tsx
import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core'
import { SortableContext, arrayMove, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Bars3Icon, PlusIcon } from '@heroicons/react/24/outline'
import { evaluationService } from '../../services/evaluationService'
import type { ChecklistItemConfig } from '../../types/evaluation'
import { useToastContext } from '../../contexts/ToastContext'

const KEY = ['evaluation-checklist-items']

function Row({ item, onSave }: { item: ChecklistItemConfig; onSave: (f: Partial<ChecklistItemConfig>) => void }) {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: item.id })
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-2 bg-white border rounded-lg px-2 py-2 ${item.ativo ? '' : 'opacity-50'}`}>
      <button type="button" className="p-1 text-gray-400 cursor-grab" {...attributes} {...listeners}><Bars3Icon className="w-4 h-4" /></button>
      <input className="flex-1 rounded-md border border-gray-200 px-2 py-1.5 text-sm" defaultValue={item.nome}
        onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== item.nome) onSave({ nome: v }) }} />
      <input className="w-36 rounded-md border border-gray-200 px-2 py-1.5 text-sm" defaultValue={item.categoria}
        onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== item.categoria) onSave({ categoria: v }) }} />
      <label className="flex items-center gap-1 text-xs text-gray-600">
        <input type="checkbox" checked={item.ativo} onChange={(e) => onSave({ ativo: e.target.checked })} /> Ativo
      </label>
    </div>
  )
}

export function EvaluationChecklistTab() {
  const qc = useQueryClient()
  const toast = useToastContext()
  const { data: items = [], isLoading } = useQuery({ queryKey: KEY, queryFn: () => evaluationService.listChecklistItems() })
  const [nome, setNome] = useState('')
  const [categoria, setCategoria] = useState('')
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  const refresh = () => qc.invalidateQueries({ queryKey: KEY })
  const safe = async (fn: () => Promise<void>) => {
    try { await fn(); await refresh() } catch (err) { toast.showError('Erro', err instanceof Error ? err.message : 'Falha ao salvar') }
  }

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const from = items.findIndex((i) => i.id === active.id)
    const to = items.findIndex((i) => i.id === over.id)
    const novo = arrayMove(items, from, to)
    qc.setQueryData(KEY, novo)
    safe(() => evaluationService.reorderChecklistItems(novo))
  }

  return (
    <div className="space-y-4 max-w-3xl">
      <p className="text-sm text-gray-600">
        Itens que aparecem no checklist de estado das novas avaliações de troca. Alterações não mudam avaliações já criadas.
      </p>
      {isLoading ? <p className="text-sm text-gray-500">Carregando…</p> : (
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            <div className="space-y-2">
              {items.map((it) => <Row key={it.id} item={it} onSave={(f) => safe(() => evaluationService.updateChecklistItem(it.id, f))} />)}
            </div>
          </SortableContext>
        </DndContext>
      )}
      <form className="flex flex-wrap gap-2" onSubmit={(e) => {
        e.preventDefault()
        if (!nome.trim() || !categoria.trim()) return
        safe(() => evaluationService.createChecklistItem(nome.trim(), categoria.trim(), items.length)).then(() => { setNome(''); setCategoria('') })
      }}>
        <input className="flex-1 min-w-[160px] rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="Novo item (ex.: Estepe)" value={nome} onChange={(e) => setNome(e.target.value)} />
        <input className="w-40 rounded-lg border border-gray-300 px-3 py-2 text-sm" placeholder="Categoria" list="checklist-categorias" value={categoria} onChange={(e) => setCategoria(e.target.value)} />
        <datalist id="checklist-categorias">{[...new Set(items.map((i) => i.categoria))].map((c) => <option key={c} value={c} />)}</datalist>
        <button type="submit" className="inline-flex items-center gap-1 px-4 py-2 rounded-lg bg-orange-600 text-white text-sm font-semibold">
          <PlusIcon className="w-4 h-4" /> Adicionar
        </button>
      </form>
    </div>
  )
}
```

- [ ] **Step 2: Registrar a aba**

Em `src/components/empresa/EmpresaSidebar.tsx`:
- Adicionar `ClipboardDocumentCheckIcon` ao import de heroicons.
- No union `EmpresaTab`, adicionar `| 'evaluationChecklist'`.
- Na seção `title: 'Leads'`, após `originOptions`:
```ts
      { id: 'evaluationChecklist', name: 'Checklist de Avaliação', description: 'Itens do checklist das avaliações de troca', icon: ClipboardDocumentCheckIcon }
```

Em `src/pages/EmpresaAdminPage.tsx`:
- Importar `import { EvaluationChecklistTab } from '../components/empresa/EvaluationChecklistTab'`.
- Junto aos outros blocos `activeTab === ...` (após o de `originOptions`), com o mesmo wrapper usado por `LossReasonsTab` (`EmpresaAdminPage.tsx:358-364`):
```tsx
            {activeTab === 'evaluationChecklist' && (
              <div className={ds.card()}>
                <div className="p-3 lg:p-4">
                  <EvaluationChecklistTab />
                </div>
              </div>
            )}
```

- [ ] **Step 3: Esconder a aba fora de lojas de veículos**

Em `EmpresaSidebar.tsx` (hoje sem filtro por nicho):
- Importar `import { useAuthContext } from '../../contexts/AuthContext'`.
- No início do componente `EmpresaSidebar`: `const { empresaNicho } = useAuthContext()`.
- Na linha `{section.items.map((item) => (` (~linha 158), trocar por:
```tsx
              {section.items
                .filter((item) => item.id !== 'evaluationChecklist' || empresaNicho === 'loja_veiculo')
                .map((item) => (
```

- [ ] **Step 4: Typecheck + verificar**

Run: `npx tsc -b`
Expected: sem erros.
No navegador como admin: `/admin?tab=evaluationChecklist` lista os 14 itens padrão → renomear um, desativar outro, arrastar para reordenar, adicionar "Estepe" (categoria Exterior) → criar nova avaliação num lead de teste: checklist reflete as mudanças; avaliação antiga mantém os nomes originais. Reverter as mudanças de teste no checklist ao final (ou combinar com o usuário).

- [ ] **Step 5: Commit**

```bash
git add src/components/empresa/EvaluationChecklistTab.tsx src/components/empresa/EmpresaSidebar.tsx src/pages/EmpresaAdminPage.tsx
git commit -m "feat(avaliacoes): configuração do checklist de avaliação no admin"
```

---

### Task 10: Verificação final

**Files:** nenhum novo.

- [ ] **Step 1: Testes e build**

Run: `npm test && npx tsc -b && npm run build`
Expected: testes verdes, typecheck limpo, build concluído.

- [ ] **Step 2: Teste SQL de novo**

Rodar `supabase/tests/vehicle_evaluations.sql` com `execute_sql`. Expected: todas as linhas `ok = true`.

- [ ] **Step 3: Fluxo ponta a ponta no navegador**

Seguir o roteiro da spec ("Verificação manual"): criar → preencher (fotos + FIPE) → enviar → aprovar com outro valor; outra → recusar → duplicar e refazer; notificações chegando para admin e vendedor; histórico do lead mostra as três entradas. Screenshot do lead e da página como prova.

- [ ] **Step 4: Limpeza de dados de teste**

Listar ao usuário as avaliações de teste criadas (ids) e, com "sim", apagá-las via SQL (os arquivos do bucket correspondentes também, com `storage.objects` via API do cliente ou painel).
