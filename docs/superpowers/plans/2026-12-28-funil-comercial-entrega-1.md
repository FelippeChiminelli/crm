# Funil comercial, entrega 1 (coleta) — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Coletar os dados que faltam ao funil: marcações por etapa do kanban, registro de visita no lead e no chat, confirmação de comparecimento e pergunta na venda.

**Architecture:** Uma tabela liga etapas a marcações e duas colunas identificam a tarefa de visita e o resultado dela. No front, regras puras em `src/utils`, acesso ao banco em `src/services` e componentes de visita em `src/components/visitas`, encaixados nas telas atuais. Nada move cards nem altera etapas.

**Tech Stack:** React 19, TypeScript, Vite, Tailwind, Supabase (Postgres 17, RLS), `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-28-funil-comercial-design.md`

## Global Constraints

- Textos da interface em pt-BR.
- Botão, pergunta na venda e aba só para empresas com nicho `loja_veiculo` (`useIsLojaVeiculo()`).
- Marcações: `simulacao`, `visita_agendada`, `visita_realizada`. Resultados: `veio`, `nao_veio`.
- Só admin grava marcações. Sugestão não conta até ser confirmada.
- Registrar visita nunca muda o card de etapa. A pergunta na venda nunca bloqueia a venda.
- Nenhum registro existente de cliente é corrigido aqui (automações sem tipo, nicho, visitas antigas).
- Nenhuma dependência nova.
- **O SQL é aplicado no Supabase antes de publicar o front.** O front atual continua funcionando com ele.
- Trabalhar em branch própria. Commit, push e publicação só com autorização do dono do projeto.

## O que foi verificado ao escrever o plano

O código abaixo foi montado em uma cópia temporária: os tipos passam ao fim de cada tarefa de código, os testes
novos passam (26) e o build conclui. **Não foram testados:** o SQL, porque o acesso ao banco é só leitura (a
Tarefa 1 traz a verificação), e as telas no navegador (Tarefa 8).

## Comportamento das automações

| Situação | Automações de tarefa |
|---|---|
| "Vai visitar" | Rodam, como nas tarefas criadas pelo kanban |
| "Já visitou" ou "Sim" na venda | Não rodam: a visita já aconteceu |
| Cliente veio antes da data agendada | O lembrete programado não sai |

## Arquivos novos

| Arquivo | Responsabilidade |
|---|---|
| `docs/superpowers/sql/2026-12-28-funil-coleta.sql` | Estrutura do banco |
| `docs/superpowers/sql/2026-12-28-funil-coleta-verificacao.sql` | Verificação do banco, com rollback |
| `src/utils/visita.ts` | Regras puras: quando confirmar, datas, título |
| `src/utils/funilMarcacoes.ts` | Lista de marcações e sugestão pelo nome |
| `src/services/visitaService.ts` | Agendar, registrar, confirmar e consultar visitas |
| `src/services/funilMarcacoesService.ts` | Ler e gravar marcações |
| `src/components/empresa/FunilMarcacoesTab.tsx` | Aba "Marcações do funil" |
| `src/components/visitas/VisitaRespostas.tsx` | Botões Veio / Não veio / Remarcar |
| `src/components/visitas/RegistrarVisitaModal.tsx` | Modal de registro |
| `src/components/visitas/RegistrarVisitaButton.tsx` | Botão que abre o modal |
| `src/components/visitas/VisitaConfirmacao.tsx` | Aviso "O cliente veio?" após o horário |
| `src/components/visitas/PerguntaVisitaVenda.tsx` | Pergunta no modal de venda |

---

### Task 1: Banco de dados

**Files:**
- Create: `docs/superpowers/sql/2026-12-28-funil-coleta.sql`
- Create: `docs/superpowers/sql/2026-12-28-funil-coleta-verificacao.sql`

**Interfaces:**
- Consumes: `public.is_admin_company(company_id uuid)`, `public.trigger_handle_task_automation()` e `public.automation_task_fired_log` (único em `rule_id, task_id`), já existentes.
- Produces: `task_types.sistema`, `tasks.visita_resultado`, tabela `funil_marcacoes_etapa(empresa_id, stage_id, marcacao)`.

- [ ] **Passo 1: criar a branch**

```bash
git switch -c feat/funil-coleta
```

- [ ] **Passo 2: escrever a verificação**

Criar `docs/superpowers/sql/2026-12-28-funil-coleta-verificacao.sql`:

```sql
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
```

- [ ] **Passo 3: escrever a estrutura**

Criar `docs/superpowers/sql/2026-12-28-funil-coleta.sql`:

```sql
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
```

- [ ] **Passo 4: aplicar no Supabase (feito pelo dono do projeto)**

No SQL Editor, rodar `docs/superpowers/sql/2026-12-28-funil-coleta.sql` e depois `docs/superpowers/sql/2026-12-28-funil-coleta-verificacao.sql`.
Esperado na verificação: término sem erro, com o aviso `OK: todas as verificações passaram`.

- [ ] **Passo 5: conferir por leitura**

```sql
select (select count(*) from public.empresas) as empresas,
       (select count(*) from public.task_types where sistema = 'visita') as tipos_visita,
       (select count(*) from public.funil_marcacoes_etapa) as marcacoes;
```

Esperado: `empresas` igual a `tipos_visita`, e `marcacoes` igual a 0.

- [ ] **Passo 6: commit**

```bash
git add docs/superpowers/sql
git commit -m "feat: estrutura de marcacoes do funil e resultado da visita" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 2: Tipos e regras puras

**Files:**
- Modify: `src/types/index.ts`
- Create: `src/utils/visita.ts`, `src/utils/funilMarcacoes.ts`
- Test: `tests/visita.test.ts`, `tests/funilMarcacoes.test.ts`

**Interfaces:**
- Consumes: `isOverdueLocal(dueDate, dueTime, now?)` de `src/utils/date.ts`.
- Produces: `visitaPrecisaConfirmar(task, agora?): boolean`, `hojeLocal(agora?): string`, `dataDaVisita(dueDate, hoje): string`, `tituloVisita(leadName): string`, `STATUS_VISITA_ABERTA`, `FunilMarcacao`, `FUNIL_MARCACOES`, `sugerirMarcacao(nomeEtapa): FunilMarcacao | null`.

- [ ] **Passo 1: escrever os testes**

Criar `tests/visita.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Task, TaskType } from '../src/types'
import { dataDaVisita, hojeLocal, tituloVisita, visitaPrecisaConfirmar } from '../src/utils/visita'

const tipoVisita = { sistema: 'visita' } as TaskType
const agora = new Date('2026-12-28T18:00:00Z') // 15h em Brasília

function tarefa(campos: Partial<Task>): Task {
  return { status: 'pendente', due_date: '2026-12-28T00:00:00+00:00', due_time: '14:00:00', task_type: tipoVisita, ...campos } as Task
}

describe('visitaPrecisaConfirmar', () => {
  it('pede confirmação depois do horário', () => {
    assert.equal(visitaPrecisaConfirmar(tarefa({}), agora), true)
    assert.equal(visitaPrecisaConfirmar(tarefa({ status: 'atrasada' }), agora), true)
  })
  it('não pede antes do horário', () => {
    assert.equal(visitaPrecisaConfirmar(tarefa({ due_time: '16:00:00' }), agora), false)
  })
  it('sem horário, só pede no dia seguinte', () => {
    assert.equal(visitaPrecisaConfirmar(tarefa({ due_time: undefined }), agora), false)
    assert.equal(visitaPrecisaConfirmar(tarefa({ due_time: undefined, due_date: '2026-12-27' }), agora), true)
  })
  it('ignora visita encerrada e outros tipos de tarefa', () => {
    assert.equal(visitaPrecisaConfirmar(tarefa({ status: 'concluida' }), agora), false)
    assert.equal(visitaPrecisaConfirmar(tarefa({ status: 'cancelada' }), agora), false)
    assert.equal(visitaPrecisaConfirmar(tarefa({ task_type: undefined }), agora), false)
  })
})

describe('datas da visita', () => {
  it('usa o dia de Brasília, não o de UTC', () => {
    assert.equal(hojeLocal(new Date('2027-01-01T01:00:00Z')), '2026-12-31')
  })
  it('mantém o dia agendado quando ele já passou', () => {
    assert.equal(dataDaVisita('2026-11-30T00:00:00+00:00', '2026-12-28'), '2026-11-30')
  })
  it('usa hoje se o cliente veio antes ou não havia data', () => {
    assert.equal(dataDaVisita('2027-01-05', '2026-12-28'), '2026-12-28')
    assert.equal(dataDaVisita(null, '2026-12-28'), '2026-12-28')
  })
  it('monta o título', () => {
    assert.equal(tituloVisita(' Ana '), 'Visita - Ana')
    assert.equal(tituloVisita(''), 'Visita - Cliente')
  })
})
```

Criar `tests/funilMarcacoes.test.ts`:

```ts
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sugerirMarcacao } from '../src/utils/funilMarcacoes'

// Nomes reais de etapas usadas pelas lojas
const casos: [string, ReturnType<typeof sugerirMarcacao>][] = [
  ['Simulação', 'simulacao'],
  ['Simular', 'simulacao'],
  ['Simulação F&I', 'simulacao'],
  ['Visita Agendada', 'visita_agendada'],
  ['visitas agendadas', 'visita_agendada'],
  ['vista agendada', 'visita_agendada'],
  ['Agendamento', 'visita_agendada'],
  ['agendados', 'visita_agendada'],
  ['Visita realizada', 'visita_realizada'],
  ['Visita/Test Drive', 'visita_realizada'],
  ['test-drive', 'visita_realizada'],
  ['Visita não realizada', null],
  ['Aguardando simulação', null],
  ['Reunião agendada', null],
  ['Vistoria agendada', null],
  ['Avaliação agendada', null],
  ['Pagamento à vista', null],
  ['Negociação', null]
]

describe('sugerirMarcacao', () => {
  for (const [nome, esperado] of casos) {
    it(`${nome} → ${esperado ?? 'nenhuma'}`, () => assert.equal(sugerirMarcacao(nome), esperado))
  }
})
```

- [ ] **Passo 2: rodar e ver falhar**

```bash
npx --no-install esbuild tests/visita.test.ts --bundle --platform=node --format=esm --outfile="${TMPDIR:-/tmp}/funil-testes/visita.test.mjs" --log-level=error && node --test "${TMPDIR:-/tmp}/funil-testes/visita.test.mjs"
```

```bash
npx --no-install esbuild tests/funilMarcacoes.test.ts --bundle --platform=node --format=esm --outfile="${TMPDIR:-/tmp}/funil-testes/funilMarcacoes.test.mjs" --log-level=error && node --test "${TMPDIR:-/tmp}/funil-testes/funilMarcacoes.test.mjs"
```

Esperado: falha com `Could not resolve "../src/utils/visita"` e `"../src/utils/funilMarcacoes"`.

- [ ] **Passo 3: tipos**

Alterar `src/types/index.ts`:

```diff
@@ -549,6 +549,7 @@ export interface TaskType {
   icon: string
   empresa_id: string
   active: boolean
+  sistema?: 'visita' | null // Tipo usado por regras do sistema, independente do nome
   created_at: string
 }
 
@@ -571,6 +572,7 @@ export interface Task {
   tags?: string[]
   estimated_hours?: number
   actual_hours?: number
+  visita_resultado?: 'veio' | 'nao_veio' | null
   created_at: string
   updated_at: string
   
@@ -620,6 +622,8 @@ export interface CreateTaskData {
   due_time?: string
   tags?: string[]
   estimated_hours?: number
+  completed_at?: string
+  visita_resultado?: 'veio' | 'nao_veio'
 }
 
 export interface UpdateTaskData {
@@ -636,6 +640,7 @@ export interface UpdateTaskData {
   tags?: string[]
   estimated_hours?: number
   actual_hours?: number
+  visita_resultado?: 'veio' | 'nao_veio' | null
 }
 
 export interface CreateTaskCommentData {
```


- [ ] **Passo 4: regras**

Criar `src/utils/visita.ts`:

```ts
import type { Task } from '../types'
import { isOverdueLocal } from './date'

const APP_TIMEZONE = 'America/Sao_Paulo'

export const STATUS_VISITA_ABERTA = ['pendente', 'em_andamento', 'atrasada'] as const

type TarefaVisita = Pick<Task, 'status' | 'due_date' | 'due_time' | 'task_type'>

/** Tarefa ainda sem desfecho. */
export function visitaEmAberto(task: Pick<Task, 'status'>): boolean {
  return (STATUS_VISITA_ABERTA as readonly string[]).includes(task.status)
}

/** Visita em aberto cujo horário já passou: falta dizer se o cliente veio. */
export function visitaPrecisaConfirmar(task: TarefaVisita, agora: Date = new Date()): boolean {
  return task.task_type?.sistema === 'visita'
    && visitaEmAberto(task)
    && isOverdueLocal(task.due_date, task.due_time, agora)
}

/** Dia de hoje (YYYY-MM-DD) no fuso do app. */
export function hojeLocal(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(agora)
}

/** Dia em que a visita aconteceu: o agendado, ou hoje se o cliente veio antes (ou não havia data). */
export function dataDaVisita(dueDate: string | null | undefined, hoje: string): string {
  const agendada = dueDate?.slice(0, 10)
  return agendada && agendada <= hoje ? agendada : hoje
}

export function tituloVisita(leadName: string): string {
  return `Visita - ${leadName.trim() || 'Cliente'}`
}
```

Criar `src/utils/funilMarcacoes.ts`:

```ts
export type FunilMarcacao = 'simulacao' | 'visita_agendada' | 'visita_realizada'

export const FUNIL_MARCACOES: { id: FunilMarcacao; nome: string }[] = [
  { id: 'simulacao', nome: 'Simulação' },
  { id: 'visita_agendada', nome: 'Visita agendada' },
  { id: 'visita_realizada', nome: 'Visita realizada' }
]

const NAO_ACONTECEU = /\b(nao|sem|aguardando|cancelad[ao]s?|recusad[ao]s?|reprovad[ao]s?|faltou)\b/

function normalizar(nome: string): string {
  return nome.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim()
}

/** Sugere a marcação do funil pelo nome da etapa. Só sugestão: quem decide é o gestor. */
export function sugerirMarcacao(nomeEtapa: string): FunilMarcacao | null {
  const nome = normalizar(nomeEtapa)
  if (NAO_ACONTECEU.test(nome)) return null
  if (/simula/.test(nome)) return 'simulacao'
  // "vista agendada" é erro de digitação comum; "à vista" sozinho não é visita
  if (/\b(visitas?|vista)\b.*\bagendad/.test(nome) || /^agenda(mentos?|d[ao]s?)\b/.test(nome)) return 'visita_agendada'
  if (/\bvisitas?\b|\btest[ -]?drive\b/.test(nome)) return 'visita_realizada'
  return null
}
```

- [ ] **Passo 5: rodar de novo os dois comandos do Passo 2**

Esperado: 8 testes passando em `visita` e 18 em `funilMarcacoes`.

- [ ] **Passo 6: conferir os tipos**

```bash
npx tsc -b
```

Esperado: nenhum erro.

- [ ] **Passo 7: commit**

```bash
git add src/types/index.ts src/utils/visita.ts src/utils/funilMarcacoes.ts tests/visita.test.ts tests/funilMarcacoes.test.ts
git commit -m "feat: regras de visita e sugestao de marcacoes" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 3: Serviços

**Files:**
- Create: `src/services/visitaService.ts`, `src/services/funilMarcacoesService.ts`
- Modify: `src/services/taskService.ts`

**Interfaces:**
- Consumes: Tarefas 1 e 2; `createTask`, `updateTask`, `logTaskEvent`, `getUserEmpresaId`.
- Produces: `getVisitaAberta(leadId): Promise<Task | null>`, `agendarVisita(leadId, data, hora): Promise<Task>`, `registrarVisitaRealizada(leadId, data): Promise<void>`, `confirmarVisita(visita, veio): Promise<void>`, `leadTemVisitaRealizada(leadId): Promise<boolean>`, `MarcacaoEtapa`, `listarMarcacoes()`, `adicionarMarcacoes(marcacoes)`, `removerMarcacao(marcacao)`.

- [ ] **Passo 1: visitas**

Criar `src/services/visitaService.ts`:

```ts
import { supabase } from './supabaseClient'
import { getUserEmpresaId } from './authService'
import { createTask, updateTask } from './taskService'
import { logTaskEvent } from './leadHistoryService'
import type { Task } from '../types'
import { dataDaVisita, hojeLocal, STATUS_VISITA_ABERTA, tituloVisita } from '../utils/visita'

type VisitaRef = Pick<Task, 'id' | 'title' | 'due_date' | 'lead_id'>

async function getTipoVisitaId(): Promise<string> {
  const empresaId = await getUserEmpresaId()
  if (!empresaId) throw new Error('Não foi possível identificar a empresa')

  const { data, error } = await supabase
    .from('task_types')
    .select('id')
    .eq('empresa_id', empresaId)
    .eq('sistema', 'visita')
    .maybeSingle()
  if (error) throw error
  if (!data) throw new Error('O tipo de tarefa de visita não está configurado para esta empresa')
  return data.id
}

/** Visita ainda sem desfecho do lead, se houver (a mais recente). */
export async function getVisitaAberta(leadId: string): Promise<Task | null> {
  const tipoId = await getTipoVisitaId()
  const { data, error } = await supabase
    .from('tasks')
    .select('*, task_type:task_types(*)')
    .eq('lead_id', leadId)
    .eq('task_type_id', tipoId)
    .in('status', [...STATUS_VISITA_ABERTA])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data as Task | null
}

/** Campos comuns da tarefa. Lead sem responsável: a visita fica com quem registrou. */
async function montarTarefa(leadId: string) {
  const [tipoId, { data: lead, error }, { data: { user } }] = await Promise.all([
    getTipoVisitaId(),
    supabase.from('leads').select('name, responsible_uuid, pipeline_id').eq('id', leadId).single(),
    supabase.auth.getUser()
  ])
  if (error) throw error
  return {
    title: tituloVisita(lead.name || ''),
    lead_id: leadId,
    pipeline_id: lead.pipeline_id || undefined,
    task_type_id: tipoId,
    assigned_to: lead.responsible_uuid || user?.id
  }
}

export async function agendarVisita(leadId: string, data: string, hora: string): Promise<Task> {
  if (await getVisitaAberta(leadId)) throw new Error('Este lead já tem uma visita em aberto')
  return createTask({ ...await montarTarefa(leadId), due_date: data, due_time: hora })
}

async function concluirVisita(visita: VisitaRef, data: string): Promise<void> {
  const mudouData = visita.due_date?.slice(0, 10) !== data
  const { error } = await supabase
    .from('tasks')
    .update({
      status: 'concluida',
      visita_resultado: 'veio',
      ...(mudouData ? { due_date: data, due_time: null } : {})
    })
    .eq('id', visita.id)
  if (error) throw error
  await registrarConclusao(visita)
}

async function registrarConclusao(visita: VisitaRef): Promise<void> {
  if (!visita.lead_id) return
  try {
    await logTaskEvent(visita.lead_id, 'task_completed', visita.title, visita.id)
  } catch (err) {
    console.error('Erro ao registrar a visita no histórico do lead:', err)
  }
}

/** Visita que já aconteceu. Se havia uma em aberto, conclui essa em vez de criar outra. */
export async function registrarVisitaRealizada(leadId: string, data: string): Promise<void> {
  const aberta = await getVisitaAberta(leadId)
  if (aberta) return concluirVisita(aberta, data)

  const criada = await createTask({
    ...await montarTarefa(leadId),
    due_date: data,
    status: 'concluida',
    // O gatilho do banco só preenche completed_at em UPDATE
    completed_at: new Date().toISOString(),
    visita_resultado: 'veio'
  })
  await registrarConclusao(criada)
}

/** Resposta à pergunta "o cliente veio?". */
export async function confirmarVisita(visita: VisitaRef, veio: boolean): Promise<void> {
  if (veio) return concluirVisita(visita, dataDaVisita(visita.due_date, hojeLocal()))
  await updateTask(visita.id, { status: 'cancelada', visita_resultado: 'nao_veio' })
}

/** O lead já visitou a loja, por tarefa concluída ou por etapa marcada como visita realizada? */
export async function leadTemVisitaRealizada(leadId: string): Promise<boolean> {
  const tipoId = await getTipoVisitaId()
  const { count, error } = await supabase
    .from('tasks')
    .select('id', { count: 'exact', head: true })
    .eq('lead_id', leadId)
    .eq('task_type_id', tipoId)
    .eq('status', 'concluida')
    .or('visita_resultado.is.null,visita_resultado.eq.veio')
  if (error) throw error
  if (count) return true

  const { data: etapas, error: erroEtapas } = await supabase
    .from('funil_marcacoes_etapa')
    .select('stage_id')
    .eq('marcacao', 'visita_realizada')
  if (erroEtapas) throw erroEtapas
  if (!etapas?.length) return false

  const { count: passagens, error: erroHistorico } = await supabase
    .from('lead_pipeline_history')
    .select('id', { count: 'exact', head: true })
    .eq('lead_id', leadId)
    .in('change_type', ['created', 'stage_changed', 'both_changed'])
    .in('stage_id', etapas.map(etapa => etapa.stage_id))
  if (erroHistorico) throw erroHistorico
  return !!passagens
}
```

- [ ] **Passo 2: marcações**

Criar `src/services/funilMarcacoesService.ts`:

```ts
import { supabase } from './supabaseClient'
import { getUserEmpresaId } from './authService'
import type { FunilMarcacao } from '../utils/funilMarcacoes'

export interface MarcacaoEtapa {
  stage_id: string
  marcacao: FunilMarcacao
}

async function exigirEmpresa(): Promise<string> {
  const empresaId = await getUserEmpresaId()
  if (!empresaId) throw new Error('Não foi possível identificar a empresa')
  return empresaId
}

export async function listarMarcacoes(): Promise<MarcacaoEtapa[]> {
  const { data, error } = await supabase
    .from('funil_marcacoes_etapa')
    .select('stage_id, marcacao')
    .eq('empresa_id', await exigirEmpresa())
  if (error) throw error
  return (data || []) as MarcacaoEtapa[]
}

export async function adicionarMarcacoes(marcacoes: MarcacaoEtapa[]): Promise<void> {
  if (marcacoes.length === 0) return
  const empresaId = await exigirEmpresa()
  const { error } = await supabase
    .from('funil_marcacoes_etapa')
    .upsert(marcacoes.map(marcacao => ({ ...marcacao, empresa_id: empresaId })), {
      onConflict: 'stage_id,marcacao',
      ignoreDuplicates: true
    })
  if (error) throw error
}

export async function removerMarcacao({ stage_id, marcacao }: MarcacaoEtapa): Promise<void> {
  const { error } = await supabase
    .from('funil_marcacoes_etapa')
    .delete()
    .eq('stage_id', stage_id)
    .eq('marcacao', marcacao)
  if (error) throw error
}
```

- [ ] **Passo 3: remarcar tira a tarefa de "atrasada"**

Hoje `rescheduleTask` muda só a data, e a tarefa continua atrasada. A correção vale para qualquer tarefa remarcada para o futuro.

Alterar `src/services/taskService.ts`:

```diff
@@ -16,6 +16,7 @@ import type {
 import SecureLogger from '../utils/logger'
 import { isCobrancaTaskTypeStorageName } from '../utils/taskTypeDisplay'
 import { logTaskEvent, logTaskRescheduled } from './leadHistoryService'
+import { isOverdueLocal } from '../utils/date'
 
 /**
  * Serviço para gerenciamento de tarefas e atividades
@@ -605,6 +606,8 @@ export const rescheduleTask = async (id: string, data: RescheduleTaskData): Prom
   const updatePayload: UpdateTaskData = {
     due_date: newDueDate,
     due_time: newDueTime,
+    // O banco só marca como atrasada; sem isto, a tarefa remarcada seguiria atrasada
+    ...(existing.status === 'atrasada' && !isOverdueLocal(newDueDate, newDueTime) ? { status: 'pendente' as const } : {}),
   }
 
   const { data: result, error } = await supabase
```


- [ ] **Passo 4: conferir os tipos**

```bash
npx tsc -b
```

Esperado: nenhum erro.

- [ ] **Passo 5: commit**

```bash
git add src/services
git commit -m "feat: servicos de visita e de marcacoes do funil" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 4: Aba "Marcações do funil"

**Files:**
- Create: `src/components/empresa/FunilMarcacoesTab.tsx`
- Modify: `src/components/empresa/EmpresaSidebar.tsx`, `src/pages/EmpresaAdminPage.tsx`

**Interfaces:**
- Consumes: `FUNIL_MARCACOES`, `sugerirMarcacao` (Tarefa 2); `listarMarcacoes`, `adicionarMarcacoes`, `removerMarcacao` (Tarefa 3).
- Produces: `FunilMarcacoesTab` e a aba `'funilMarcacoes'` em `EmpresaTab`.

- [ ] **Passo 1: componente**

Criar `src/components/empresa/FunilMarcacoesTab.tsx`:

```tsx
import { useCallback, useEffect, useState } from 'react'
import { SparklesIcon } from '@heroicons/react/24/outline'
import type { Pipeline, Stage } from '../../types'
import { useToastContext } from '../../contexts/ToastContext'
import { getPipelines } from '../../services/pipelineService'
import { adicionarMarcacoes, listarMarcacoes, removerMarcacao, type MarcacaoEtapa } from '../../services/funilMarcacoesService'
import { ds } from '../../utils/designSystem'
import { FUNIL_MARCACOES, sugerirMarcacao, type FunilMarcacao } from '../../utils/funilMarcacoes'

type PipelineComEtapas = Pipeline & { stages?: Stage[] }

const chave = (stageId: string, marcacao: FunilMarcacao) => `${stageId}:${marcacao}`

export function FunilMarcacoesTab() {
  const { showSuccess, showError } = useToastContext()
  const [pipelines, setPipelines] = useState<PipelineComEtapas[]>([])
  const [marcacoes, setMarcacoes] = useState<MarcacaoEtapa[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState(false)
  const [salvando, setSalvando] = useState(false)

  const carregar = useCallback(async () => {
    setCarregando(true)
    setErro(false)
    try {
      const [resultado, atuais] = await Promise.all([getPipelines(true), listarMarcacoes()])
      if (resultado.error) throw resultado.error
      setPipelines((resultado.data || []) as PipelineComEtapas[])
      setMarcacoes(atuais)
    } catch (err) {
      console.error('Erro ao carregar marcações do funil:', err)
      setErro(true)
    } finally {
      setCarregando(false)
    }
  }, [])

  useEffect(() => { carregar() }, [carregar])

  const marcadas = new Set(marcacoes.map(m => chave(m.stage_id, m.marcacao)))
  const etapasMarcadas = new Set(marcacoes.map(m => m.stage_id))
  // Só sugere para etapa sem marcação, para não insistir no que o gestor já decidiu
  const sugestoes: MarcacaoEtapa[] = pipelines
    .flatMap(pipeline => pipeline.stages || [])
    .filter(etapa => !etapasMarcadas.has(etapa.id))
    .flatMap(etapa => {
      const marcacao = sugerirMarcacao(etapa.name)
      return marcacao ? [{ stage_id: etapa.id, marcacao }] : []
    })
  const sugeridas = new Set(sugestoes.map(s => chave(s.stage_id, s.marcacao)))

  const salvar = async (acao: () => Promise<void>, sucesso?: string) => {
    setSalvando(true)
    try {
      await acao()
      setMarcacoes(await listarMarcacoes())
      if (sucesso) showSuccess(sucesso)
    } catch (err) {
      console.error('Erro ao salvar marcação do funil:', err)
      showError('Erro ao salvar marcação', 'Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  const alternar = (item: MarcacaoEtapa) =>
    salvar(() => marcadas.has(chave(item.stage_id, item.marcacao)) ? removerMarcacao(item) : adicionarMarcacoes([item]))

  if (carregando) return <p className="py-8 text-center text-sm text-gray-500">Carregando etapas...</p>

  if (erro) {
    return (
      <div className="py-8 text-center">
        <p className="mb-3 text-sm text-red-600">Não foi possível carregar as marcações.</p>
        <button type="button" onClick={carregar} className={ds.button('secondary')}>Tentar novamente</button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Marcações do funil</h3>
          <p className="mt-1 text-sm text-gray-600">
            Indique o que cada etapa significa no funil comercial. As etapas e os cards não mudam. Leads, conversas,
            simulações do F&I e vendas já são contados automaticamente.
          </p>
        </div>
        {sugestoes.length > 0 && (
          <button
            type="button"
            disabled={salvando}
            onClick={() => salvar(() => adicionarMarcacoes(sugestoes), 'Sugestões aceitas')}
            className={`${ds.button('primary')} flex-shrink-0`}
          >
            <SparklesIcon className="h-5 w-5" />
            Aceitar {sugestoes.length === 1 ? 'a sugestão' : `as ${sugestoes.length} sugestões`}
          </button>
        )}
      </div>

      {pipelines.length === 0 && <p className="text-sm text-gray-500">Nenhuma pipeline ativa encontrada.</p>}

      {pipelines.map(pipeline => (
        <section key={pipeline.id} className="overflow-hidden rounded-lg border border-gray-200">
          <h4 className="border-b border-gray-200 bg-gray-50 px-4 py-2 text-sm font-semibold text-gray-800">{pipeline.name}</h4>
          <ul className="divide-y divide-gray-100">
            {[...(pipeline.stages || [])].sort((a, b) => a.position - b.position).map(etapa => (
              <li key={etapa.id} className="flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="flex items-center gap-2 text-sm text-gray-900">
                  <span className="h-2.5 w-2.5 flex-shrink-0 rounded-full" style={{ backgroundColor: etapa.color }} />
                  {etapa.name}
                </span>
                <span className="flex flex-wrap gap-1.5">
                  {FUNIL_MARCACOES.map(({ id, nome }) => {
                    const marcada = marcadas.has(chave(etapa.id, id))
                    const sugerida = sugeridas.has(chave(etapa.id, id))
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={marcada}
                        disabled={salvando}
                        onClick={() => alternar({ stage_id: etapa.id, marcacao: id })}
                        className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-60 ${
                          marcada
                            ? 'border-teal-600 bg-teal-600 text-white'
                            : sugerida
                              ? 'border-dashed border-teal-500 bg-teal-50 text-teal-700'
                              : 'border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {nome}{sugerida && ' (sugestão)'}
                      </button>
                    )
                  })}
                </span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}
```

- [ ] **Passo 2: menu e página**

Alterar `src/components/empresa/EmpresaSidebar.tsx`:

```diff
@@ -6,6 +6,7 @@ import {
   AdjustmentsHorizontalIcon,
   XCircleIcon,
   MapPinIcon,
+  FunnelIcon,
   ChatBubbleLeftRightIcon,
   BoltIcon,
   CpuChipIcon,
@@ -18,6 +19,7 @@ import {
   ChevronLeftIcon,
   ChevronRightIcon
 } from '@heroicons/react/24/outline'
+import { useIsLojaVeiculo } from '../../hooks/useIsLojaVeiculo'
 
 export type EmpresaTab =
   | 'overview'
@@ -27,6 +29,7 @@ export type EmpresaTab =
   | 'customFields'
   | 'lossReasons'
   | 'originOptions'
+  | 'funilMarcacoes'
   | 'whatsapps'
   | 'automations'
   | 'agente'
@@ -41,6 +44,7 @@ export interface EmpresaTabItem {
   name: string
   description: string
   icon: typeof BuildingOfficeIcon
+  somenteLojaVeiculo?: boolean
 }
 
 interface EmpresaTabSection {
@@ -63,7 +67,8 @@ export const empresaTabSections: EmpresaTabSection[] = [
       { id: 'routing', name: 'Roteamento de Leads', description: 'Distribuição automática de leads', icon: ArrowsRightLeftIcon },
       { id: 'customFields', name: 'Campos Personalizados', description: 'Configurar campos', icon: AdjustmentsHorizontalIcon },
       { id: 'lossReasons', name: 'Motivos de Perda', description: 'Gerenciar motivos de perda', icon: XCircleIcon },
-      { id: 'originOptions', name: 'Origens', description: 'Restringir origens permitidas nos leads', icon: MapPinIcon }
+      { id: 'originOptions', name: 'Origens', description: 'Restringir origens permitidas nos leads', icon: MapPinIcon },
+      { id: 'funilMarcacoes', name: 'Marcações do funil', description: 'Etapas que contam no funil comercial', icon: FunnelIcon, somenteLojaVeiculo: true }
     ]
   },
   {
@@ -108,6 +113,7 @@ export function EmpresaSidebar({
   onMobileClose
 }: EmpresaSidebarProps) {
   const showLabel = !isCollapsed || isMobileOpen
+  const isLojaVeiculo = useIsLojaVeiculo()
 
   return (
     <aside
@@ -155,7 +161,7 @@ export function EmpresaSidebar({
               </p>
             )}
             <div className="space-y-1">
-              {section.items.map((item) => (
+              {section.items.filter(item => !item.somenteLojaVeiculo || isLojaVeiculo).map((item) => (
                 <SidebarItem
                   key={item.id}
                   item={item}
```

Alterar `src/pages/EmpresaAdminPage.tsx`:

```diff
@@ -15,6 +15,7 @@ import { ManageCustomFieldsList } from '../components/leads/ManageCustomFieldsMo
 import { LeadRoutingTab } from '../components/empresa/LeadRoutingTab'
 import { LossReasonsTab } from '../components/empresa/LossReasonsTab'
 import { OriginOptionsTab } from '../components/empresa/OriginOptionsTab'
+import { FunilMarcacoesTab } from '../components/empresa/FunilMarcacoesTab'
 import { AgenteSdrTab } from '../components/empresa/AgenteSdrTab'
 import { NotificationSettingsTab } from '../components/empresa/notifications/NotificationSettingsTab'
 import { EmpresaSidebar, getEmpresaTabItem, type EmpresaTab } from '../components/empresa/EmpresaSidebar'
@@ -371,6 +372,14 @@ export default function EmpresaAdminPageSimplified() {
               </div>
             )}
 
+            {activeTab === 'funilMarcacoes' && (
+              <div className={ds.card()}>
+                <div className="p-3 lg:p-4">
+                  <FunilMarcacoesTab />
+                </div>
+              </div>
+            )}
+
             {activeTab === 'automations' && (
               <div className={ds.card()}>
                 <div className="p-3 lg:p-6">
```


- [ ] **Passo 3: conferir os tipos**

```bash
npx tsc -b
```

Esperado: nenhum erro.

- [ ] **Passo 4: commit**

```bash
git add src/components/empresa src/pages/EmpresaAdminPage.tsx
git commit -m "feat: aba de marcacoes do funil" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 5: Botão "Registrar visita" no lead e no chat

**Files:**
- Create: `src/components/visitas/VisitaRespostas.tsx`, `src/components/visitas/RegistrarVisitaModal.tsx`, `src/components/visitas/RegistrarVisitaButton.tsx`
- Modify: `src/components/leads/detail-modal/LeadDetailHeader.tsx`, `src/components/leads/page/LeadPageHeader.tsx`, `src/components/leads/LeadDetailModal.tsx`, `src/pages/LeadPage.tsx`, `src/components/chat/ChatWindow.tsx`

**Interfaces:**
- Consumes: serviços da Tarefa 3, `hojeLocal` (Tarefa 2), `TaskRescheduleForm` e `rescheduleTask`.
- Produces: `<VisitaRespostas visita onRespondida onRemarcar />`, `<RegistrarVisitaButton leadId? leadName onRegistrada? />` e a função local `recarregarTarefas` em `LeadDetailModal` e `LeadPage`, usada nas Tarefas 6 e 7.

- [ ] **Passo 1: componentes**

Criar `src/components/visitas/VisitaRespostas.tsx`:

```tsx
import { useState } from 'react'
import type { Task } from '../../types'
import { useToastContext } from '../../contexts/ToastContext'
import { confirmarVisita } from '../../services/visitaService'

interface VisitaRespostasProps {
  visita: Task
  onRespondida: () => void | Promise<void>
  onRemarcar: () => void
}

const BOTAO = 'px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-50'

/** Botões Veio / Não veio / Remarcar de uma visita em aberto. */
export function VisitaRespostas({ visita, onRespondida, onRemarcar }: VisitaRespostasProps) {
  const { showSuccess, showError } = useToastContext()
  const [salvando, setSalvando] = useState(false)

  const responder = async (veio: boolean) => {
    setSalvando(true)
    try {
      await confirmarVisita(visita, veio)
      showSuccess(veio ? 'Visita confirmada' : 'Registrado que o cliente não veio')
      await onRespondida()
    } catch (err) {
      console.error('Erro ao confirmar visita:', err)
      showError('Erro ao confirmar visita', 'Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    // As listas abrem a tarefa ao clicar na linha
    <div className="flex flex-wrap gap-1.5" onClick={e => e.stopPropagation()}>
      <button type="button" disabled={salvando} onClick={() => responder(true)} className={`${BOTAO} bg-green-600 border-green-600 text-white hover:bg-green-700`}>
        Veio
      </button>
      <button type="button" disabled={salvando} onClick={() => responder(false)} className={`${BOTAO} bg-white border-red-300 text-red-600 hover:bg-red-50`}>
        Não veio
      </button>
      <button type="button" disabled={salvando} onClick={onRemarcar} className={`${BOTAO} bg-white border-gray-300 text-gray-700 hover:bg-gray-50`}>
        Remarcar
      </button>
    </div>
  )
}
```

Criar `src/components/visitas/RegistrarVisitaModal.tsx`:

```tsx
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { XMarkIcon } from '@heroicons/react/24/outline'
import type { Task } from '../../types'
import { useToastContext } from '../../contexts/ToastContext'
import { useEscapeKey } from '../../hooks/useEscapeKey'
import { agendarVisita, getVisitaAberta, registrarVisitaRealizada } from '../../services/visitaService'
import { rescheduleTask } from '../../services/taskService'
import { formatDueDateTimePTBR } from '../../utils/date'
import { ds } from '../../utils/designSystem'
import { hojeLocal } from '../../utils/visita'
import { TaskRescheduleForm, type RescheduleFormData } from '../tasks/TaskRescheduleForm'
import { VisitaRespostas } from './VisitaRespostas'

interface RegistrarVisitaModalProps {
  leadId: string
  leadName: string
  onClose: () => void
  onRegistrada?: () => void | Promise<void>
}

type Modo = 'agendar' | 'realizada'

const mensagem = (err: unknown) => (err instanceof Error ? err.message : 'Tente novamente.')

export function RegistrarVisitaModal({ leadId, leadName, onClose, onRegistrada }: RegistrarVisitaModalProps) {
  const { showSuccess, showError } = useToastContext()
  const hoje = hojeLocal()
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)
  const [aberta, setAberta] = useState<Task | null>(null)
  const [remarcando, setRemarcando] = useState(false)
  const [modo, setModo] = useState<Modo>('agendar')
  const [data, setData] = useState(hoje)
  const [hora, setHora] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEscapeKey(true, onClose)

  useEffect(() => {
    let ativo = true
    getVisitaAberta(leadId)
      .then(visita => { if (ativo) setAberta(visita) })
      .catch(err => {
        console.error('Erro ao buscar visita em aberto:', err)
        if (ativo) setErro('Não foi possível carregar as visitas deste lead.')
      })
      .finally(() => { if (ativo) setCarregando(false) })
    return () => { ativo = false }
  }, [leadId])

  const concluir = async () => {
    await onRegistrada?.()
    onClose()
  }

  const trocarModo = (novo: Modo) => {
    setModo(novo)
    setData(hoje)
  }

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault()
    setSalvando(true)
    try {
      if (modo === 'agendar') await agendarVisita(leadId, data, hora)
      else await registrarVisitaRealizada(leadId, data)
      showSuccess(modo === 'agendar' ? 'Visita agendada' : 'Visita registrada')
      await concluir()
    } catch (err) {
      console.error('Erro ao registrar visita:', err)
      showError('Erro ao registrar visita', mensagem(err))
    } finally {
      setSalvando(false)
    }
  }

  const remarcar = async (dados: RescheduleFormData) => {
    if (!aberta) return
    setSalvando(true)
    try {
      await rescheduleTask(aberta.id, { ...dados, due_time: dados.due_time || undefined })
      showSuccess('Visita remarcada')
      await concluir()
    } catch (err) {
      console.error('Erro ao remarcar visita:', err)
      showError('Erro ao remarcar visita', mensagem(err))
    } finally {
      setSalvando(false)
    }
  }

  const conteudo = () => {
    if (carregando) return <p className="py-6 text-center text-sm text-gray-500">Carregando...</p>
    if (erro) return <p className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-600">{erro}</p>

    if (aberta && remarcando) {
      return (
        <TaskRescheduleForm
          currentDueDate={aberta.due_date?.slice(0, 10)}
          currentDueTime={aberta.due_time?.slice(0, 5)}
          isSubmitting={salvando}
          onSubmit={remarcar}
          onCancel={() => setRemarcando(false)}
        />
      )
    }

    if (aberta) {
      return (
        <div className="space-y-3">
          <p className="text-sm text-gray-700">
            Este lead já tem uma visita em aberto: <strong>{formatDueDateTimePTBR(aberta.due_date, aberta.due_time?.slice(0, 5))}</strong>
          </p>
          <VisitaRespostas visita={aberta} onRespondida={concluir} onRemarcar={() => setRemarcando(true)} />
        </div>
      )
    }

    return (
      <form onSubmit={salvar} className="space-y-4">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-gray-100 p-1">
          {([['agendar', 'Vai visitar'], ['realizada', 'Já visitou']] as const).map(([id, rotulo]) => (
            <button
              key={id}
              type="button"
              aria-pressed={modo === id}
              onClick={() => trocarModo(id)}
              className={`rounded-md py-2 text-sm font-medium transition-colors ${modo === id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500'}`}
            >
              {rotulo}
            </button>
          ))}
        </div>

        <div className={modo === 'agendar' ? 'grid grid-cols-2 gap-3' : ''}>
          <label className="block text-sm font-medium text-gray-700">
            Data
            <input
              type="date"
              required
              value={data}
              min={modo === 'agendar' ? hoje : undefined}
              max={modo === 'realizada' ? hoje : undefined}
              onChange={e => setData(e.target.value)}
              className={`${ds.input()} mt-1`}
            />
          </label>
          {modo === 'agendar' && (
            <label className="block text-sm font-medium text-gray-700">
              Horário
              <input type="time" required value={hora} onChange={e => setHora(e.target.value)} className={`${ds.input()} mt-1`} />
            </label>
          )}
        </div>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={salvando} className={ds.button('secondary')}>Cancelar</button>
          <button type="submit" disabled={salvando} className={ds.button('primary')}>{salvando ? 'Salvando...' : 'Salvar'}</button>
        </div>
      </form>
    )
  }

  // Portal: o chat usa transform, que prenderia o "fixed" dentro da conversa
  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black bg-opacity-50 p-4">
      <div role="dialog" aria-modal="true" aria-label="Registrar visita" className="max-h-full w-full max-w-md overflow-y-auto rounded-xl bg-white p-5 shadow-xl">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-gray-900">Registrar visita</h3>
            <p className="truncate text-sm text-gray-500">{leadName}</p>
          </div>
          <button type="button" onClick={onClose} title="Fechar" className="text-gray-400 hover:text-gray-600">
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>
        {conteudo()}
      </div>
    </div>,
    document.body
  )
}
```

Criar `src/components/visitas/RegistrarVisitaButton.tsx`:

```tsx
import { useState } from 'react'
import { MapPinIcon } from '@heroicons/react/24/outline'
import { useIsLojaVeiculo } from '../../hooks/useIsLojaVeiculo'
import { RegistrarVisitaModal } from './RegistrarVisitaModal'

interface RegistrarVisitaButtonProps {
  leadId?: string
  leadName: string
  onRegistrada?: () => void | Promise<void>
}

export function RegistrarVisitaButton({ leadId, leadName, onRegistrada }: RegistrarVisitaButtonProps) {
  const isLojaVeiculo = useIsLojaVeiculo()
  const [aberto, setAberto] = useState(false)
  if (!isLojaVeiculo) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        disabled={!leadId}
        title={leadId ? 'Registrar visita' : 'Vincule esta conversa a um lead para registrar a visita'}
        className="flex flex-shrink-0 items-center gap-1 rounded-lg bg-teal-600 p-2 text-xs font-medium text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 sm:px-2.5 sm:py-1.5"
      >
        <MapPinIcon className="h-4 w-4" />
        <span className="hidden sm:inline">Visita</span>
      </button>
      {aberto && leadId && (
        <RegistrarVisitaModal leadId={leadId} leadName={leadName} onClose={() => setAberto(false)} onRegistrada={onRegistrada} />
      )}
    </>
  )
}
```

- [ ] **Passo 2: detalhe do lead (modal e página)**

Alterar `src/components/leads/detail-modal/LeadDetailHeader.tsx`:

```diff
@@ -10,6 +10,7 @@ import {
   ArrowTopRightOnSquareIcon,
 } from '@heroicons/react/24/outline'
 import type { Lead } from '../../../types'
+import { RegistrarVisitaButton } from '../../visitas/RegistrarVisitaButton'
 
 interface LeadDetailHeaderProps {
   lead: Lead
@@ -27,6 +28,7 @@ interface LeadDetailHeaderProps {
   onMarkAsLost: () => void
   onReactivate: () => void
   onUnmarkSale: () => void
+  onVisitaRegistrada: () => void | Promise<void>
   onClose: () => void
 }
 
@@ -42,7 +44,7 @@ export function LeadDetailHeader(props: LeadDetailHeaderProps) {
   const {
     lead, isInitialLoading, isEditing, isReadOnly, showEdit,
     canNavigatePrevious, canNavigateNext, onNavigatePrevious, onNavigateNext,
-    onOpenPage, onEdit, onMarkAsSold, onMarkAsLost, onReactivate, onUnmarkSale, onClose,
+    onOpenPage, onEdit, onMarkAsSold, onMarkAsLost, onReactivate, onUnmarkSale, onVisitaRegistrada, onClose,
   } = props
 
   const showActions = !isInitialLoading && !isEditing && !isReadOnly
@@ -87,6 +89,7 @@ export function LeadDetailHeader(props: LeadDetailHeaderProps) {
                 <span className="hidden sm:inline">Editar</span>
               </button>
             )}
+            <RegistrarVisitaButton leadId={lead.id} leadName={lead.name} onRegistrada={onVisitaRegistrada} />
             <button onClick={onMarkAsSold} className="p-2 sm:px-2.5 sm:py-1.5 text-xs font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 active:bg-green-800 transition-colors touch-manipulation flex items-center gap-1" title="Marcar como venda concluída">
               <CheckCircleIcon className="w-4 h-4" />
               <span className="hidden sm:inline">Vendido</span>
```

Alterar `src/components/leads/page/LeadPageHeader.tsx`:

```diff
@@ -8,6 +8,7 @@ import {
   XMarkIcon,
 } from '@heroicons/react/24/outline'
 import type { Lead, Pipeline, Stage } from '../../../types'
+import { RegistrarVisitaButton } from '../../visitas/RegistrarVisitaButton'
 
 interface LeadPageHeaderProps {
   lead: Lead
@@ -21,6 +22,7 @@ interface LeadPageHeaderProps {
   onMarkAsLost: () => void
   onReactivate: () => void
   onUnmarkSale: () => void
+  onVisitaRegistrada: () => void | Promise<void>
   stages: Stage[]
   pipelines: Pipeline[]
 }
@@ -37,6 +39,7 @@ export function LeadPageHeader({
   onMarkAsLost,
   onReactivate,
   onUnmarkSale,
+  onVisitaRegistrada,
   stages,
   pipelines,
 }: LeadPageHeaderProps) {
@@ -143,6 +146,7 @@ export function LeadPageHeader({
                       <PencilIcon className="w-4 h-4" />
                       <span className="hidden sm:inline">Editar</span>
                     </button>
+                    <RegistrarVisitaButton leadId={lead.id} leadName={lead.name} onRegistrada={onVisitaRegistrada} />
                     <button
                       onClick={onMarkAsSold}
                       className="p-2 sm:px-3 sm:py-1.5 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 transition-colors flex items-center gap-1"
```

Alterar `src/components/leads/LeadDetailModal.tsx`:

```diff
@@ -115,6 +115,11 @@ export function LeadDetailModal(props: LeadDetailModalProps) {
 
   const activeId = sections.some(s => s.id === activeSection) ? activeSection : 'info'
 
+  const recarregarTarefas = async () => {
+    await m.loadLeadTasksData()
+    await m.loadHistory()
+  }
+
   // O balão de chat dispara a conversa em vez de trocar a seção exibida
   const handleSelectSection = (id: string) => {
     if (id === 'chat') {
@@ -279,6 +284,7 @@ export function LeadDetailModal(props: LeadDetailModalProps) {
           onReactivate={() => m.setShowReactivateModal(true)}
           onUnmarkSale={() => m.setShowUnmarkSaleModal(true)}
           onClose={onClose}
+          onVisitaRegistrada={recarregarTarefas}
         />
 
         {/* Conteúdo scrollável */}
@@ -344,10 +350,7 @@ export function LeadDetailModal(props: LeadDetailModalProps) {
             m.setSelectedTaskForEdit(null)
           }}
           onSubmit={m.handleEditTaskSubmit}
-          onRefresh={async () => {
-            await m.loadLeadTasksData()
-            await m.loadHistory()
-          }}
+          onRefresh={recarregarTarefas}
           onDelete={m.isAdmin ? m.handleDeleteTask : undefined}
         />
```

Alterar `src/pages/LeadPage.tsx`:

```diff
@@ -154,6 +154,10 @@ export default function LeadPage() {
     }
   }
 
+  const recarregarTarefas = async () => {
+    await Promise.all([data.reloadTasks(), data.reloadHistory()])
+  }
+
   // Marcar como vendido
   const handleMarkAsSold = async (
     soldValue: number,
@@ -223,6 +227,7 @@ export default function LeadPage() {
           onUnmarkSale={handleUnmarkSale}
           stages={data.stages}
           pipelines={data.pipelines}
+          onVisitaRegistrada={recarregarTarefas}
         />
 
         {/* Aviso de somente leitura */}
```


- [ ] **Passo 3: chat**

Alterar `src/components/chat/ChatWindow.tsx`:

```diff
@@ -4,6 +4,7 @@ import type { ChatConversation, UnifiedChatMessage, SendMessageData, SendMessage
 import { SendMessageBar } from './SendMessageBar'
 import { UnifiedChatTimeline } from './UnifiedChatTimeline'
 import { InstanceSendPicker } from './InstanceSendPicker'
+import { RegistrarVisitaButton } from '../visitas/RegistrarVisitaButton'
 import { useChatAutoScroll } from '../../hooks/useChatAutoScroll'
 
 interface ChatWindowProps {
@@ -122,6 +123,7 @@ export function ChatWindow({
             )}
           </p>
         </div>
+        <RegistrarVisitaButton key={selectedConversation.id} leadId={selectedConversation.lead_id} leadName={leadName} />
       </div>
 
       <UnifiedChatTimeline
```


- [ ] **Passo 4: conferir os tipos**

```bash
npx tsc -b
```

Esperado: nenhum erro.

- [ ] **Passo 5: commit**

```bash
git add src/components/visitas src/components/leads src/components/chat src/pages/LeadPage.tsx
git commit -m "feat: botao de registrar visita no lead e no chat" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 6: Confirmação depois do horário

**Files:**
- Create: `src/components/visitas/VisitaConfirmacao.tsx`
- Modify: `src/components/leads/detail-modal/LeadTasksCard.tsx`, `src/components/leads/LeadDetailModal.tsx`, `src/components/leads/page/LeadTasksSection.tsx`, `src/pages/LeadPage.tsx`, `src/components/tasks/TasksList.tsx`, `src/components/tasks/TasksListDesktop.tsx`, `src/components/tasks/TasksListMobile.tsx`, `src/pages/TasksPage.tsx`, `src/components/tasks/EditTaskModal.tsx`

**Interfaces:**
- Consumes: `visitaPrecisaConfirmar` (Tarefa 2), `VisitaRespostas` e `recarregarTarefas` (Tarefa 5).
- Produces: `<VisitaConfirmacao task onRespondida onRemarcar className? />`, que não mostra nada quando não há o que confirmar.

- [ ] **Passo 1: componente**

Criar `src/components/visitas/VisitaConfirmacao.tsx`:

```tsx
import type { Task } from '../../types'
import { visitaPrecisaConfirmar } from '../../utils/visita'
import { VisitaRespostas } from './VisitaRespostas'

interface VisitaConfirmacaoProps {
  task: Task
  onRespondida: () => void | Promise<void>
  onRemarcar: () => void
  className?: string
}

/** Pergunta se o cliente veio. Só aparece em tarefa de visita com o horário vencido. */
export function VisitaConfirmacao({ task, onRespondida, onRemarcar, className = '' }: VisitaConfirmacaoProps) {
  if (!visitaPrecisaConfirmar(task)) return null

  return (
    <div className={`rounded-lg border border-teal-200 bg-teal-50 p-2 ${className}`}>
      <p className="mb-1.5 text-xs font-medium text-teal-800">O cliente veio?</p>
      <VisitaRespostas visita={task} onRespondida={onRespondida} onRemarcar={onRemarcar} />
    </div>
  )
}
```

- [ ] **Passo 2: tarefas no lead**

Alterar `src/components/leads/detail-modal/LeadTasksCard.tsx`:

```diff
@@ -6,12 +6,14 @@ import {
 import type { Task } from '../../../types'
 import { formatDueDateTimePTBR } from '../../../utils/date'
 import { SectionCard } from './SectionCard'
+import { VisitaConfirmacao } from '../../visitas/VisitaConfirmacao'
 
 interface LeadTasksCardProps {
   tasks: Task[]
   loadingTasks: boolean
   onNewTask: () => void
   onOpenTask: (task: Task) => void
+  onVisitaRespondida: () => void | Promise<void>
 }
 
 const STATUS_BADGE: Record<string, { label: string; className: string }> = {
@@ -23,7 +25,7 @@ const STATUS_BADGE: Record<string, { label: string; className: string }> = {
 }
 
 export function LeadTasksCard(props: LeadTasksCardProps) {
-  const { tasks, loadingTasks, onNewTask, onOpenTask } = props
+  const { tasks, loadingTasks, onNewTask, onOpenTask, onVisitaRespondida } = props
 
   const actions = (
     <button
@@ -65,6 +67,7 @@ export function LeadTasksCard(props: LeadTasksCardProps) {
                     Vencimento: {formatDueDateTimePTBR(task.due_date, task.due_time)}
                   </p>
                 )}
+                <VisitaConfirmacao task={task} onRespondida={onVisitaRespondida} onRemarcar={() => onOpenTask(task)} className="mt-2" />
               </div>
             )
           })
```

Alterar `src/components/leads/LeadDetailModal.tsx`:

```diff
@@ -160,6 +160,7 @@ export function LeadDetailModal(props: LeadDetailModalProps) {
             loadingTasks={m.loadingTasks}
             onNewTask={() => m.setShowNewTaskModal(true)}
             onOpenTask={m.openEditTask}
+            onVisitaRespondida={recarregarTarefas}
           />
         )
       case 'procura':
```

Alterar `src/components/leads/page/LeadTasksSection.tsx`:

```diff
@@ -10,6 +10,7 @@ import EditTaskModal from '../../tasks/EditTaskModal'
 import { updateTask, deleteTask } from '../../../services/taskService'
 import type { Task } from '../../../types'
 import { useAuthContext } from '../../../contexts/AuthContext'
+import { VisitaConfirmacao } from '../../visitas/VisitaConfirmacao'
 import { useDeleteConfirmation } from '../../../hooks/useDeleteConfirmation'
 
 interface LeadTasksSectionProps {
@@ -90,8 +91,8 @@ export function LeadTasksSection({ tasks, leadId, pipelineId, onReload }: LeadTa
             const isDone = task.status === 'concluida' || task.status === 'cancelada'
 
             return (
+              <div key={task.id}>
               <button
-                key={task.id}
                 onClick={() => setEditingTask(task)}
                 className="w-full text-left p-3 rounded-lg border border-gray-200 hover:border-gray-300 hover:bg-gray-50 transition-colors"
               >
@@ -119,6 +120,8 @@ export function LeadTasksSection({ tasks, leadId, pipelineId, onReload }: LeadTa
                   </div>
                 </div>
               </button>
+              <VisitaConfirmacao task={task} onRespondida={onReload} onRemarcar={() => setEditingTask(task)} className="mt-1" />
+              </div>
             )
           })}
         </div>
```

Alterar `src/pages/LeadPage.tsx`:

```diff
@@ -304,7 +304,7 @@ export default function LeadPage() {
                   tasks={data.tasks}
                   leadId={lead.id}
                   pipelineId={lead.pipeline_id}
-                  onReload={data.reloadTasks}
+                  onReload={recarregarTarefas}
                 />
 
                 <LeadConversationsSection
```


- [ ] **Passo 3: página de Tarefas**

Alterar `src/components/tasks/TasksList.tsx`:

```diff
@@ -8,6 +8,7 @@ interface TasksListProps {
   onEditTask: (task: Task) => void
   onDeleteTask?: (taskId: string) => Promise<void>
   getResponsibleName: (assignedTo?: string) => string
+  onVisitaRespondida: () => void | Promise<void>
   selectedIds?: Set<string>
   onToggleSelect?: (id: string) => void
   onSelectAllPage?: (selected: boolean) => void
@@ -22,6 +23,7 @@ export function TasksList({
   onEditTask,
   onDeleteTask,
   getResponsibleName,
+  onVisitaRespondida,
   selectedIds,
   onToggleSelect,
   onSelectAllPage
@@ -34,6 +36,7 @@ export function TasksList({
         onEditTask={onEditTask}
         onDeleteTask={onDeleteTask}
         getResponsibleName={getResponsibleName}
+        onVisitaRespondida={onVisitaRespondida}
         selectedIds={selectedIds}
         onToggleSelect={onToggleSelect}
         onSelectAllPage={onSelectAllPage}
@@ -47,6 +50,7 @@ export function TasksList({
       onEditTask={onEditTask}
       onDeleteTask={onDeleteTask}
       getResponsibleName={getResponsibleName}
+      onVisitaRespondida={onVisitaRespondida}
       selectedIds={selectedIds}
       onToggleSelect={onToggleSelect}
     />
```

Alterar `src/components/tasks/TasksListDesktop.tsx`:

```diff
@@ -7,12 +7,14 @@ import {
 } from '@heroicons/react/24/outline'
 import type { Task } from '../../types'
 import { formatDueDateTimePTBR, isOverdueLocal } from '../../utils/date'
+import { VisitaConfirmacao } from '../visitas/VisitaConfirmacao'
 
 interface TasksListDesktopProps {
   tasks: Task[]
   onEditTask: (task: Task) => void
   onDeleteTask?: (taskId: string) => Promise<void>
   getResponsibleName: (assignedTo?: string) => string
+  onVisitaRespondida: () => void | Promise<void>
   selectedIds?: Set<string>
   onToggleSelect?: (id: string) => void
   onSelectAllPage?: (selected: boolean) => void
@@ -27,6 +29,7 @@ export function TasksListDesktop({
   onEditTask, 
   onDeleteTask, 
   getResponsibleName,
+  onVisitaRespondida,
   selectedIds,
   onToggleSelect,
   onSelectAllPage
@@ -153,6 +156,7 @@ export function TasksListDesktop({
                         )}
                       </div>
                     )}
+                    <VisitaConfirmacao task={task} onRespondida={onVisitaRespondida} onRemarcar={() => onEditTask(task)} className="mt-2" />
                   </div>
                 </div>
               </div>
```

Alterar `src/components/tasks/TasksListMobile.tsx`:

```diff
@@ -7,6 +7,7 @@ import {
 } from '@heroicons/react/24/outline'
 import type { Task } from '../../types'
 import { formatDueDateTimePTBR, isOverdueLocal } from '../../utils/date'
+import { VisitaConfirmacao } from '../visitas/VisitaConfirmacao'
 import { cn } from '../../utils/designSystem'
 
 interface TasksListMobileProps {
@@ -14,6 +15,7 @@ interface TasksListMobileProps {
   onEditTask: (task: Task) => void
   onDeleteTask?: (taskId: string) => Promise<void>
   getResponsibleName: (assignedTo?: string) => string
+  onVisitaRespondida: () => void | Promise<void>
   selectedIds?: Set<string>
   onToggleSelect?: (id: string) => void
 }
@@ -27,6 +29,7 @@ export function TasksListMobile({
   onEditTask, 
   onDeleteTask, 
   getResponsibleName,
+  onVisitaRespondida,
   selectedIds,
   onToggleSelect
 }: TasksListMobileProps) {
@@ -201,6 +204,8 @@ export function TasksListMobile({
               )}
             </div>
 
+            <VisitaConfirmacao task={task} onRespondida={onVisitaRespondida} onRemarcar={() => onEditTask(task)} className="mb-3" />
+
             {/* Ações */}
             <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
               <button
```

Alterar `src/pages/TasksPage.tsx`:

```diff
@@ -700,6 +700,7 @@ export default function TasksPage() {
                 onEditTask={handleEditTask}
                 onDeleteTask={canDeleteTasks ? handleDeleteTask : undefined}
                 getResponsibleName={getResponsibleName}
+                onVisitaRespondida={loadTasks}
                 selectedIds={selectionMode ? bulk.selectedIds : undefined}
                 onToggleSelect={selectionMode ? bulk.toggleSelect : undefined}
               />
@@ -768,6 +769,7 @@ export default function TasksPage() {
                   onEditTask={handleEditTask}
                   onDeleteTask={canDeleteTasks ? handleDeleteTask : undefined}
                   getResponsibleName={getResponsibleName}
+                  onVisitaRespondida={loadTasks}
                   selectedIds={selectionMode ? bulk.selectedIds : undefined}
                   onToggleSelect={selectionMode ? bulk.toggleSelect : undefined}
                   onSelectAllPage={selectionMode ? handleSelectAllPage : undefined}
```


- [ ] **Passo 4: modal da tarefa, que também atende a Agenda**

Alterar `src/components/tasks/EditTaskModal.tsx`:

```diff
@@ -25,6 +25,7 @@ import { LeadDetailModal } from '../leads/LeadDetailModal'
 import { useToastContext } from '../../contexts/ToastContext'
 import { formatTaskTypeName } from '../../utils/taskTypeDisplay'
 import { rescheduleTask } from '../../services/taskService'
+import { VisitaConfirmacao } from '../visitas/VisitaConfirmacao'
 import { TaskRescheduleForm } from './TaskRescheduleForm'
 import type { RescheduleFormData } from './TaskRescheduleForm'
 import { TaskRescheduleHistory } from './TaskRescheduleHistory'
@@ -462,6 +463,14 @@ export default function EditTaskModal({
 
           {!isEditing && !isRescheduling ? (
             <div className="space-y-4 lg:space-y-6">
+              <VisitaConfirmacao
+                task={task}
+                onRespondida={async () => {
+                  await onRefresh?.()
+                  onClose()
+                }}
+                onRemarcar={() => setIsRescheduling(true)}
+              />
               {/* Seção: Informações Básicas */}
               <div className={`rounded-lg p-3 lg:p-4 ${isEditing ? 'bg-orange-50' : 'bg-gray-50'}`}>
                 <h4 className="text-sm font-semibold text-gray-900 mb-3 lg:mb-4 flex items-center gap-2">
```


- [ ] **Passo 5: conferir os tipos**

```bash
npx tsc -b
```

Esperado: nenhum erro.

- [ ] **Passo 6: commit**

```bash
git add src/components src/pages/LeadPage.tsx src/pages/TasksPage.tsx
git commit -m "feat: confirmacao de comparecimento da visita" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 7: Pergunta ao marcar venda

**Files:**
- Create: `src/components/visitas/PerguntaVisitaVenda.tsx`
- Modify: `src/components/leads/SaleModal.tsx`, `src/components/leads/LeadDetailModal.tsx`, `src/hooks/useLeadDetailModal.ts`, `src/pages/LeadPage.tsx`, `src/pages/KanbanPage.tsx`

**Interfaces:**
- Consumes: `leadTemVisitaRealizada`, `registrarVisitaRealizada` (Tarefa 3), `recarregarTarefas` (Tarefa 5).
- Produces: `SaleModal` exige `leadId: string` e aceita `onVisitaRegistrada?`. `onConfirm` passa a ser `Promise<boolean | void>`: `false` significa que a venda não foi salva, e a visita não é registrada.

No Kanban, a venda automática é gravada depois que `onConfirm` termina. Se ela falhar ali, a visita informada fica registrada mesmo assim, o que está correto: o cliente visitou a loja.

- [ ] **Passo 1: componente**

Criar `src/components/visitas/PerguntaVisitaVenda.tsx`:

```tsx
import { useEffect, useState } from 'react'
import { useIsLojaVeiculo } from '../../hooks/useIsLojaVeiculo'
import { leadTemVisitaRealizada } from '../../services/visitaService'
import { ds } from '../../utils/designSystem'

interface PerguntaVisitaVendaProps {
  leadId: string
  /** Dia da venda (YYYY-MM-DD): sugestão e limite para a data da visita. */
  dataVenda: string
  /** Data da visita, ou null se não houve ou não se sabe. */
  onChange: (dataVisita: string | null) => void
  disabled?: boolean
}

type Resposta = 'sim' | 'nao' | 'nao_sei'

const OPCOES: { id: Resposta; rotulo: string }[] = [
  { id: 'sim', rotulo: 'Sim' },
  { id: 'nao', rotulo: 'Não' },
  { id: 'nao_sei', rotulo: 'Não sei' }
]

/** Aparece na venda só quando o lead não tem visita registrada. Nunca bloqueia a venda. */
export function PerguntaVisitaVenda({ leadId, dataVenda, onChange, disabled }: PerguntaVisitaVendaProps) {
  const isLojaVeiculo = useIsLojaVeiculo()
  const [perguntar, setPerguntar] = useState(false)
  const [resposta, setResposta] = useState<Resposta | null>(null)
  const [dataEscolhida, setDataEscolhida] = useState<string | null>(null)

  useEffect(() => {
    if (!isLojaVeiculo) return
    let ativo = true
    leadTemVisitaRealizada(leadId)
      .then(tem => { if (ativo) setPerguntar(!tem) })
      .catch(err => console.error('Erro ao verificar visitas do lead:', err))
    return () => { ativo = false }
  }, [isLojaVeiculo, leadId])

  // Acompanha a data da venda até o usuário escolher outra
  const dataVisita = dataEscolhida || dataVenda
  useEffect(() => {
    onChange(resposta === 'sim' && dataVisita ? dataVisita : null)
  }, [resposta, dataVisita, onChange])

  if (!perguntar) return null

  return (
    <fieldset disabled={disabled}>
      <legend className="mb-2 block text-sm font-medium text-gray-700">O cliente visitou a loja?</legend>
      <div className="flex gap-2">
        {OPCOES.map(({ id, rotulo }) => (
          <button
            key={id}
            type="button"
            aria-pressed={resposta === id}
            onClick={() => setResposta(id)}
            className={`flex-1 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
              resposta === id ? 'border-green-600 bg-green-50 text-green-700' : 'border-gray-300 text-gray-700 hover:bg-gray-50'
            }`}
          >
            {rotulo}
          </button>
        ))}
      </div>
      {resposta === 'sim' && (
        <label className="mt-3 block text-sm text-gray-700">
          Data da visita
          <input
            type="date"
            value={dataVisita}
            max={dataVenda || undefined}
            onChange={e => setDataEscolhida(e.target.value)}
            className={`${ds.input()} mt-1`}
          />
        </label>
      )}
    </fieldset>
  )
}
```

- [ ] **Passo 2: modal de venda**

Alterar `src/components/leads/SaleModal.tsx`:

```diff
@@ -2,6 +2,9 @@ import { useState, useEffect } from 'react'
 import { XMarkIcon, CheckCircleIcon } from '@heroicons/react/24/outline'
 import { ds } from '../../utils/designSystem'
 import { useEscapeKey } from '../../hooks/useEscapeKey'
+import { useToastContext } from '../../contexts/ToastContext'
+import { registrarVisitaRealizada } from '../../services/visitaService'
+import { PerguntaVisitaVenda } from '../visitas/PerguntaVisitaVenda'
 
 interface SaleResponsibleUser {
   uuid: string
@@ -11,12 +14,15 @@ interface SaleResponsibleUser {
 interface SaleModalProps {
   isOpen: boolean
   onClose: () => void
+  /** `false` indica que a venda não foi salva (o erro já foi exibido por quem trata). */
   onConfirm: (
     soldValue: number,
     saleNotes: string,
     soldAt: string,
     responsibleUuid?: string
-  ) => Promise<void>
+  ) => Promise<boolean | void>
+  leadId: string
+  onVisitaRegistrada?: () => void | Promise<void>
   leadName: string
   estimatedValue?: number
   isLoading?: boolean
@@ -28,6 +34,8 @@ export function SaleModal({
   isOpen,
   onClose,
   onConfirm,
+  leadId,
+  onVisitaRegistrada,
   leadName,
   estimatedValue,
   isLoading = false,
@@ -39,6 +47,8 @@ export function SaleModal({
   const [soldAt, setSoldAt] = useState<string>('')
   const [responsibleUuid, setResponsibleUuid] = useState<string>('')
   const [error, setError] = useState<string | null>(null)
+  const [dataVisita, setDataVisita] = useState<string | null>(null)
+  const { showWarning } = useToastContext()
 
   // Gerar datetime-local formatado para agora
   const getLocalDateTimeNow = () => {
@@ -67,6 +77,7 @@ export function SaleModal({
       setSoldAt('')
       setResponsibleUuid('')
       setError(null)
+      setDataVisita(null)
     }
   }, [isOpen])
 
@@ -74,6 +85,17 @@ export function SaleModal({
     (a.full_name || '').localeCompare(b.full_name || '', 'pt-BR')
   )
 
+  // A venda já está salva: uma falha aqui só avisa
+  const salvarVisita = async (data: string) => {
+    try {
+      await registrarVisitaRealizada(leadId, data)
+      await onVisitaRegistrada?.()
+    } catch (err) {
+      console.error('Erro ao registrar a visita da venda:', err)
+      showWarning('Venda salva, mas a visita não foi registrada', 'Registre a visita em Tarefas, no lead.')
+    }
+  }
+
   const handleSubmit = async () => {
     // Validações
     if (!soldValue || soldValue.trim() === '') {
@@ -107,12 +129,13 @@ export function SaleModal({
     setError(null)
 
     try {
-      await onConfirm(
+      const vendaSalva = await onConfirm(
         valueNumber,
         saleNotes.trim(),
         soldAtDate.toISOString(),
         responsibleUuid || undefined
       )
+      if (vendaSalva !== false && dataVisita) await salvarVisita(dataVisita)
     } catch (err) {
       console.error('Erro ao confirmar venda:', err)
       setError(err instanceof Error ? err.message : 'Erro ao confirmar venda')
@@ -237,6 +260,8 @@ export function SaleModal({
               </div>
             )}
 
+            <PerguntaVisitaVenda leadId={leadId} dataVenda={soldAt.slice(0, 10)} onChange={setDataVisita} disabled={isLoading} />
+
             {/* Observações */}
             <div>
               <label className="block text-sm font-medium text-gray-700 mb-2">
```


- [ ] **Passo 3: quem abre o modal**

Alterar `src/components/leads/LeadDetailModal.tsx`:

```diff
@@ -284,8 +284,8 @@ export function LeadDetailModal(props: LeadDetailModalProps) {
           onMarkAsLost={() => m.setShowLossReasonModal(true)}
           onReactivate={() => m.setShowReactivateModal(true)}
           onUnmarkSale={() => m.setShowUnmarkSaleModal(true)}
-          onClose={onClose}
           onVisitaRegistrada={recarregarTarefas}
+          onClose={onClose}
         />
 
         {/* Conteúdo scrollável */}
@@ -389,6 +389,8 @@ export function LeadDetailModal(props: LeadDetailModalProps) {
           isOpen={m.showSaleModal}
           onClose={() => m.setShowSaleModal(false)}
           onConfirm={m.handleMarkAsSold}
+          leadId={currentLead.id}
+          onVisitaRegistrada={recarregarTarefas}
           leadName={currentLead.name}
           estimatedValue={currentLead.value}
           isLoading={m.markingAsSold}
```

Alterar `src/hooks/useLeadDetailModal.ts`:

```diff
@@ -799,7 +799,7 @@ export function useLeadDetailModal({
     soldAt: string,
     responsibleUuid?: string
   ) => {
-    if (!currentLead) return
+    if (!currentLead) return false
     try {
       setMarkingAsSold(true)
       const { data: updatedLead, error } = await markLeadAsSold(currentLead.id, soldValue, saleNotes, false, soldAt, responsibleUuid)
@@ -811,9 +811,11 @@ export function useLeadDetailModal({
       }
       await loadHistory()
       setShowSaleModal(false)
+      return true
     } catch (err) {
       console.error('Erro ao marcar lead como vendido:', err)
       setError(err instanceof Error ? err.message : 'Erro ao marcar lead como vendido')
+      return false
     } finally {
       setMarkingAsSold(false)
     }
```

Alterar `src/pages/LeadPage.tsx`:

```diff
@@ -170,8 +170,10 @@ export default function LeadPage() {
       showSuccess('Lead marcado como venda concluída!')
       setShowSaleModal(false)
       await data.reload()
+      return true
     } catch (err) {
       showError('Erro ao marcar como vendido', err instanceof Error ? err.message : '')
+      return false
     }
   }
 
@@ -225,9 +227,9 @@ export default function LeadPage() {
           onMarkAsLost={() => setShowLossModal(true)}
           onReactivate={handleReactivate}
           onUnmarkSale={handleUnmarkSale}
+          onVisitaRegistrada={recarregarTarefas}
           stages={data.stages}
           pipelines={data.pipelines}
-          onVisitaRegistrada={recarregarTarefas}
         />
 
         {/* Aviso de somente leitura */}
@@ -323,6 +325,8 @@ export default function LeadPage() {
         isOpen={showSaleModal}
         onClose={() => setShowSaleModal(false)}
         onConfirm={handleMarkAsSold}
+        leadId={lead.id}
+        onVisitaRegistrada={recarregarTarefas}
         leadName={lead.name}
         estimatedValue={lead.value}
         users={data.users}
```

Alterar `src/pages/KanbanPage.tsx`:

```diff
@@ -1118,6 +1118,7 @@ export default function KanbanPage() {
                 if (autoSaleContext?.resolve) autoSaleContext.resolve(null)
                 setAutoSaleContext(null)
               }}
+              leadId={autoSaleContext.leadId}
               leadName={autoSaleContext.leadName}
               estimatedValue={autoSaleContext.estimatedValue}
               users={empresaUsersList}
```


- [ ] **Passo 4: conferir os tipos**

```bash
npx tsc -b
```

Esperado: nenhum erro.

- [ ] **Passo 5: commit**

```bash
git add src/components src/hooks/useLeadDetailModal.ts src/pages/LeadPage.tsx src/pages/KanbanPage.tsx
git commit -m "feat: pergunta sobre visita ao marcar venda" -m "Co-Authored-By: Claude Opus 5.6 <noreply@anthropic.com>"
```

---

### Task 8: Verificação final

**Files:** nenhum. Exige a Tarefa 1 aplicada no Supabase.

- [ ] **Passo 1: testes, lint e build**

```bash
D="${TMPDIR:-/tmp}/funil-testes"; for f in tests/*.test.ts; do npx --no-install esbuild "$f" --bundle --platform=node --format=esm --outfile="$D/$(basename "$f" .ts).mjs" --log-level=error || exit 1; done; node --test "$D"/*.mjs
```

```bash
npx eslint src/components src/pages src/hooks src/services src/utils
```

```bash
npm run build
```

Esperado: testes passando, nenhum **erro** novo de lint (o projeto já tem avisos) e build concluído.

- [ ] **Passo 2: conferir no navegador, em uma empresa de teste, com um lead cujo telefone seja da equipe**

| Ação | Esperado |
|---|---|
| Empresa > Marcações do funil, "Aceitar as sugestões" e recarregar | Marcações mantidas |
| Lead > Visita > Vai visitar | Tarefa pendente na Agenda e em Tarefas; card na mesma etapa |
| Clicar em Visita de novo | Mostra a visita em aberto, sem criar outra |
| Conversa com lead > Visita > Já visitou | Tarefa concluída no lead; nenhuma mensagem enviada |
| Conversa sem lead | Botão desabilitado com explicação |
| Visita vencida: Veio, Não veio e Remarcar, no lead, em Tarefas e na Agenda | Concluída, cancelada e pendente com a nova data |
| Vender lead sem visita, respondendo "Sim" | Venda salva e visita concluída na data informada |
| Vender lead com visita | A pergunta não aparece |
| Vender pelo Kanban, em etapa de venda automática | Mesma pergunta, mesma gravação |
| Empresa de outro nicho | Sem botão, sem pergunta e sem aba |
| Lead, chat e modal a 375 px de largura | Nada cortado; botão só com o ícone |

- [ ] **Passo 3: conferir que a visita retroativa não disparou automação**

```sql
select l.rule_name, l.action_type, l.status, l.created_at
  from public.automation_run_log l
  join public.tasks t on t.id = l.target_id::uuid
 where l.target_type = 'task' and t.visita_resultado = 'veio' and l.created_at >= t.completed_at;
```

Esperado: nenhuma linha.
