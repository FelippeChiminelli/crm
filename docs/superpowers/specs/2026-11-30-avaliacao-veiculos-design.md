# Avaliação de veículos de troca — design

Data: 2026-11-30 · Status: aprovado em conversa, aguardando revisão da spec

## Objetivo

Trazer para o CRM a avaliação do veículo que o cliente quer dar na troca, como parte do
processo comercial. O **vendedor avalia**, o **admin da loja aprova** (ou recusa, ou aprova
com outro valor), e toda avaliação fica **atrelada ao lead**.

## Decisões tomadas

| Tema | Decisão |
|---|---|
| Fluxo | Vendedor preenche e propõe valor → envia → admin aprova / aprova com outro valor / recusa com motivo |
| Quem aprova | Apenas admins da loja (`profiles.is_admin = true`). Sem permissão nova |
| Vínculo | Toda avaliação pertence a um lead (`lead_id` obrigatório). Um lead pode ter várias |
| Conteúdo | Dados do carro + fotos + checklist de estado + reparos previstos + referência FIPE |
| FIPE | Consulta automática (marca → modelo → ano → valor) via API pública Parallelum v2 |
| Checklist | Padrão do sistema, semeado por loja; admin da loja edita |
| Estoque | **Não integra.** A avaliação é só registro; o estoque segue vindo da sincronização n8n / cadastro manual |
| Interface | Card "Avaliação de troca" no detalhe do lead + página "Avaliações" no menu (fila do admin) |
| Recusada | Fica como registro imutável; vendedor pode "Duplicar e refazer" |

## Modelo de dados

Todas as tabelas têm `empresa_id` e RLS de isolamento por empresa no padrão já usado
(`empresa_id = (select empresa_id from profiles where uuid = auth.uid())`).

### `vehicle_evaluations`

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | uuid pk | |
| `empresa_id` | uuid not null | fk empresas |
| `lead_id` | uuid not null | fk leads, `on delete cascade` |
| `created_by` | uuid not null | vendedor autor (`auth.uid()` no insert) |
| `status` | text not null | `rascunho` \| `aguardando_aprovacao` \| `aprovada` \| `recusada` (check) — default `rascunho` |
| `fipe_marca_codigo`, `fipe_modelo_codigo`, `fipe_ano_codigo` | text | códigos da API FIPE |
| `marca`, `modelo`, `ano_modelo`, `combustivel` | text | nomes legíveis vindos da FIPE |
| `fipe_codigo` | text | código FIPE do veículo |
| `fipe_valor` | numeric(12,2) | valor no momento da consulta |
| `fipe_mes_referencia` | text | ex.: "novembro de 2026" |
| `placa` | text | |
| `km` | integer | |
| `cor` | text | |
| `observacoes` | text | |
| `valor_proposto` | numeric(12,2) | definido pelo vendedor |
| `valor_aprovado` | numeric(12,2) | definido pelo admin na aprovação |
| `motivo_recusa` | text | obrigatório quando `recusada` |
| `enviado_em` | timestamptz | |
| `decidido_por` | uuid | admin que decidiu |
| `decidido_em` | timestamptz | |
| `duplicada_de` | uuid | fk self, preenchido no "Duplicar e refazer" |
| `created_at`, `updated_at` | timestamptz | |

Índices: `(empresa_id, status, enviado_em)`, `(lead_id)`.

### `vehicle_evaluation_photos`

`id`, `empresa_id`, `evaluation_id` (fk cascade), `file_path`, `ordem` int, `created_at`.
Arquivos no bucket novo `vehicle-evaluations`, caminho `{empresa_id}/{evaluation_id}/{uuid}.jpg`.
Políticas de storage restringem leitura/escrita à pasta da empresa do usuário.

### `vehicle_evaluation_repairs`

`id`, `empresa_id`, `evaluation_id` (fk cascade), `descricao` text not null,
`custo` numeric(12,2) not null default 0, `ordem` int.

### `evaluation_checklist_items` (configuração da loja)

`id`, `empresa_id`, `nome` text not null, `categoria` text not null, `ordem` int,
`ativo` boolean default true, `created_at`.

Checklist padrão semeado para cada loja (na criação da loja, via trigger/rotina de criação
existente, e uma vez por migration para as lojas atuais):

| Categoria | Itens |
|---|---|
| Exterior | Lataria, Pintura, Vidros, Pneus |
| Mecânica | Suspensão, Motor, Câmbio, Ar-condicionado, Elétrica |
| Interior | Interior |
| Documentação | Documentação, Chave reserva, Manual, Revisões |

### `vehicle_evaluation_checklist` (respostas)

`id`, `empresa_id`, `evaluation_id` (fk cascade), `item_nome` text, `categoria` text,
`ordem` int, `estado` text (`ok` \| `avaria` \| `reparar`, nullable = não respondido),
`observacao` text.

Nome e categoria são **copiados** do item da loja quando a avaliação é criada (só itens
ativos). Renomear/remover itens depois não altera avaliações existentes.

## Regras de acesso e transições

**Leitura:** todos os usuários da loja veem todas as avaliações da loja (mesmo padrão dos leads).

**Escrita direta (RLS):** `vehicle_evaluations` e tabelas filhas (fotos, reparos, checklist)
só aceitam insert/update/delete quando a avaliação está em `rascunho` **e**
`created_by = auth.uid()`. A coluna `status` e as colunas de decisão (`valor_aprovado`,
`motivo_recusa`, `decidido_*`, `enviado_em`) não podem ser alteradas por update direto
(trigger `before update` rejeita mudança nelas fora das RPCs).

`evaluation_checklist_items`: leitura para todos da loja; escrita só para admins.

**Transições — somente via RPC (`security definer`, validam empresa do chamador):**

| RPC | Quem | De → Para | Validações |
|---|---|---|---|
| `enviar_avaliacao(id)` | autor | `rascunho` → `aguardando_aprovacao` | FIPE preenchida (`fipe_valor` not null), `km` not null, `valor_proposto` > 0, ≥ 1 foto |
| `aprovar_avaliacao(id, valor)` | admin | `aguardando_aprovacao` → `aprovada` | `valor` > 0; grava `valor_aprovado = valor` (pode diferir do proposto) |
| `recusar_avaliacao(id, motivo)` | admin | `aguardando_aprovacao` → `recusada` | `motivo` não vazio |
| `duplicar_avaliacao(id)` | qualquer usuário da loja | cria nova em `rascunho` | origem `recusada`; copia dados, checklist, reparos e linhas de foto (apontando para o **mesmo `file_path`**, sem copiar arquivos); `created_by = auth.uid()`, `duplicada_de = id` |

Como fotos podem ser compartilhadas entre avaliações duplicadas, o arquivo só é removido do
storage quando nenhuma outra linha de `vehicle_evaluation_photos` referencia o mesmo `file_path`.

Decisões usam `update ... where status = 'aguardando_aprovacao'`; se nenhuma linha for
afetada, a RPC retorna erro "Avaliação já decidida por {nome}".

Exclusão: o autor pode excluir avaliação em `rascunho` (remove fotos do storage pelo cliente).
Avaliações enviadas não são excluídas pela interface.

## Telas

### Card "Avaliação de troca" no `LeadDetailModal`

Nova seção com entrada no `SectionNav`, seguindo o padrão de `LeadProcuraCard` /
`LeadAttachmentsCard`.

- Vazio: botão "Nova avaliação".
- Lista: cada avaliação em linha compacta — miniatura da 1ª foto, "Modelo Ano · km",
  badge de status, FIPE, proposto (ou aprovado quando houver). Recusada mostra o motivo.
  Clique abre a tela da avaliação.
- Badges: Rascunho (cinza), Aguardando (amarelo), Aprovada (verde), Recusada (vermelho).

### Tela da avaliação (`EvaluationModal`)

Modal em desktop, tela cheia em mobile. Uma página rolável com blocos:

1. **Veículo** — selects encadeados FIPE (marca → modelo → ano); valor FIPE e mês de
   referência exibidos abaixo. Placa, km (máscara), cor, observações.
2. **Fotos** — "Tirar/Adicionar fotos" (`<input type="file" accept="image/*" capture multiple>`),
   compressão no cliente antes do upload, grade com reordenar (DnD Kit) e remover.
3. **Checklist** — itens agrupados por categoria; três botões grandes OK / Avaria / Reparar
   e observação opcional por item.
4. **Reparos** — linhas descrição + custo (R$), adicionar/remover, total somado.
5. **Resumo de valor** — FIPE, − total de reparos, = referência; ao lado, valor proposto e
   "% da FIPE".

Rodapé por estado:

| Estado | Autor (vendedor) | Admin |
|---|---|---|
| Rascunho | Autosave + "Enviar para aprovação" + "Excluir" | Só leitura (se não for autor) |
| Aguardando | Só leitura | "Recusar" (pede motivo) / "Aprovar" (campo valor pré-preenchido com o proposto, editável) |
| Aprovada | Só leitura, destaque do valor aprovado | Só leitura |
| Recusada | Só leitura + "Duplicar e refazer" | Só leitura |

Autosave: debounce ~1s após alteração em campos do rascunho; indicador "Salvo / Salvando…".

### Página "Avaliações" (`/avaliacoes`)

Item no menu abaixo de Estoque, visível para todos. Para admins, badge com a contagem de
`aguardando_aprovacao`.

- Abas: Aguardando aprovação · Aprovadas · Recusadas · Rascunhos · Todas. Admin abre em
  "Aguardando"; vendedor em "Todas".
- Filtros: vendedor, período (datas no horário de Brasília, como no restante do CRM), busca
  por placa / modelo / nome do cliente.
- Desktop: tabela — cliente (link para o lead), veículo, vendedor, FIPE, proposto, aprovado,
  status, tempo aguardando. Mobile: cards no padrão de `LeadsListMobile`.
- Clique abre o mesmo `EvaluationModal`; admin decide direto daqui.

### Configuração do checklist

Nova aba "Avaliações" no `EmpresaAdminPage`: lista de itens com categoria, arrastar para
reordenar, renomear, ativar/desativar, adicionar novo.

## FIPE

- `src/services/fipeService.ts` com interface própria (`getMarcas`, `getModelos(marca)`,
  `getAnos(marca, modelo)`, `getValor(marca, modelo, ano)`), implementada sobre
  `https://fipe.parallelum.com.br/api/v2/cars/...`, chamada direto do navegador.
- Cache: React Query com `staleTime` longo para marcas/modelos/anos, persistido também em
  `localStorage` (marcas e modelos mudam pouco).
- A avaliação grava valor + mês de referência no momento da consulta; não é recalculada depois.
- Falha da API: selects mostram erro com "Tentar novamente". Rascunho pode ser salvo sem
  FIPE; envio para aprovação exige FIPE.
- Trocar a fonte no futuro (tabela paga, proxy via Edge Function) muda só esse arquivo.

## Notificações e histórico

Geradas dentro das RPCs via `criar_notificacao` (função existente), com
`ref_id = evaluation_id` e `url = /avaliacoes?id={id}`:

- `enviar_avaliacao` → cada admin da loja: "Nova avaliação aguardando aprovação · {modelo ano} · {vendedor}".
- `aprovar_avaliacao` → autor: "Avaliação aprovada · {modelo ano} · R$ {valor_aprovado}".
- `recusar_avaliacao` → autor: "Avaliação recusada · {modelo ano} · {motivo}".
- Ao decidir, as notificações de "aguardando" com aquele `ref_id` são marcadas como lidas
  para todos os admins.

As três transições também registram entrada no histórico de sistema do lead (mesma fonte
usada por `LeadSystemHistoryCard`).

## Erros e casos de borda

- Decisão concorrente entre admins: tratada pela condição de status na RPC (ver acima).
- Lead excluído: avaliações e filhas apagadas em cascata; arquivos órfãos no bucket
  removidos pela rotina de exclusão de lead no cliente (mesmo tratamento de anexos).
- Upload de foto falhou: foto marcada com erro na grade e opção "Tentar de novo"; o rascunho
  continua salvo.
- Valores: `numeric(12,2)`, máscara R$ nos campos de dinheiro e de milhar no km.

## Testes

- Unitários: o projeto ainda não tem runner de testes; adicionar **Vitest** (dev dependency,
  script `test`) e cobrir as funções puras de `src/utils/evaluationCalc.ts`: cálculo de
  referência (FIPE − reparos), % da FIPE, validação de envio (mesmas regras da RPC).
- SQL das RPCs/RLS: vendedor não consegue aprovar; edição após envio é rejeitada; update
  direto de `status` é rejeitado; segunda decisão retorna erro; usuário de outra empresa
  não lê nem altera.
- Verificação manual no navegador: criar → preencher (com fotos e FIPE) → enviar → aprovar
  com outro valor; outra avaliação → recusar → duplicar e refazer; notificações chegando.

## Fora do escopo (v1)

- Enviar o carro avaliado para o estoque.
- Relatórios/dashboards de avaliações.
- Consulta de placa (débitos, sinistro, restrições).
- PDF da avaliação.
