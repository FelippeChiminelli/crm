# Funil comercial e planejador de meta — design

Data: 2026-12-28 · Status: aprovado em conversa, aguardando revisão da spec

## Objetivo

Mostrar ao gestor a conversão entre as principais etapas comerciais e responder:
"para vender 20 carros, de quantas visitas, simulações, conversas e leads eu preciso?".

Nada muda no processo atual das lojas: etapas, cards e automações ficam como estão.
O funil é uma camada de leitura sobre os dados que já existem.

## Decisões tomadas

| Tema | Decisão |
|---|---|
| Etapas do funil | Leads → Conversas → Simulações → Visitas → Vendas, iguais para todas as lojas |
| Vínculo com o kanban | Marcações por etapa (como tags) em tabela própria, confirmadas pelo gestor |
| Visita que conta | Só a **realizada**. As agendadas aparecem ao lado, com a taxa de comparecimento |
| Registro de visita | Botão no lead e no chat, que gera tarefa "Visita Cliente" na Agenda |
| Taxas | Volumes do mês (não por safra de leads): cerca de 1/3 das vendas vem de leads de meses anteriores |
| Período | Sempre mês fechado ou mês corrente, no fuso America/Sao_Paulo |
| Onde fica | Topo da Central Geral (`/dashboard`); detalhe em Analytics > Funil de Conversão |
| Público | Empresas com nicho `loja_veiculo` |
| Dicas da Central | Removidas; o sistema já tem notificações |

## Regras de contagem

Cada lead conta **no máximo uma vez por etapa em cada mês**.

| Etapa | Conta quando, dentro do mês |
|---|---|
| Leads | `leads.created_at` cai no mês |
| Conversas | O lead tem conversa em que o **cliente** enviou mensagem. No banco, `direction = 'outbound'` é o cliente |
| Simulações | Existe `fi_simulacoes` do lead com `status = 'concluida'` (ao menos um banco respondeu, aprovando ou reprovando) **ou** o lead entrou em etapa marcada `simulacao` |
| Visitas agendadas | Tarefa de visita com data no mês, em qualquer status, **ou** entrada em etapa marcada `visita_agendada` |
| Visitas | Tarefa de visita concluída sem resultado `nao_veio` **ou** entrada em etapa marcada `visita_realizada` |
| Vendas | `status = 'venda_confirmada'` e `sold_at` no mês |

- **Entrada em etapa:** registro de `lead_pipeline_history` dos tipos `created`, `stage_changed`
  ou `both_changed`, com `stage_id` diferente de `previous_stage_id`.
- **Data da visita:** `due_date` da tarefa; sem ela, `completed_at`. Assim, dar baixa hoje numa
  visita antiga conta no mês em que ela aconteceu.
- **Agendadas incluem as realizadas:** toda visita realizada também conta como agendada, para o
  comparecimento nunca passar de 100%.
- **Vendedor:** cada lead é atribuído ao responsável atual (`leads.responsible_uuid`).
- **Taxa da passagem:** volume da etapa ÷ volume da etapa anterior. Pode passar de 100%, pois são
  volumes do mês; nesse caso a tela mostra o valor com uma explicação.

### Etapa "não configurada"

Aparece no lugar do número, com atalho para as marcações, só em **Simulações**, quando está zerada no
mês e a loja não tem o módulo F&I nem etapa marcada `simulacao`.

Visitas nunca exigem marcação: são medidas pelas tarefas de visita, e a marcação é um complemento
opcional. Sem registro, a etapa mostra zero.

A passagem que envolve uma etapa não configurada mostra "—".

## Planejador de meta

Fica no bloco `FunilMetaCard`, logo abaixo do funil, com mês próprio (anterior, atual e os dois
próximos). O gestor informa a meta de vendas e o cálculo volta etapa por etapa.

Cada etapa parte de quantos registros a loja faz **por venda**, e não do encadeamento das taxas.
Encadeando, uma etapa sem histórico distorcia as outras: em uma loja real, 30 vendas pediriam cerca de 620
leads, mas a loja faz 1 venda a cada 75 leads, ou seja, precisa de uns 2.250.

O arredondamento é só na exibição, para o mais próximo. Com 20 vendas e as taxas de referência,
o resultado é 60 visitas, 200 simulações, 400 conversas e 800 leads.

**Origem de cada taxa, nesta ordem:**

1. **Definida pelo gestor** para o mês. Recalcula a passagem e todas as etapas antes dela.
2. **Histórico da loja:** registros da etapa ÷ vendas, somando os últimos 3 meses fechados. Só vale
   com ao menos 5 vendas e 30 registros na etapa, e se ela tiver ao menos tantos registros quanto vendas.
3. **Estimativa padrão**, a partir da etapa seguinte (conversas partem dos leads, se eles têm histórico): lead→conversa 50%, conversa→simulação 50%, simulação→visita 30%, visita→venda 1/3.

A tela marca com "≈" as etapas estimadas e mostra em cada taxa "padrão", "histórico" (só quando as
duas etapas da passagem têm histórico) ou "ajustada". No começo, é normal que as visitas usem a referência,
porque o histórico delas é fraco.

**Ritmo e gargalo**

- Esperado até hoje = necessário × dias corridos do mês ÷ dias do mês.
- Gargalo = etapa configurada com o menor realizado ÷ esperado, se estiver abaixo de 90%.
  Em empate, vale a etapa mais próxima do início do funil.
- Mês fechado compara com a meta inteira.
- Sem meta definida, o funil mostra volumes e taxas, e o gestor vê "Definir meta".

**Meta por vendedor:** opcional. Sem ela, o vendedor vê os próprios números e taxas, sem ritmo.
As metas dos vendedores não precisam somar a da loja.

## Modelo de dados

As tabelas têm `empresa_id` e RLS de isolamento por empresa no padrão atual. Só admin grava.

### `funil_marcacoes_etapa`

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | uuid pk | |
| `empresa_id` | uuid not null | fk empresas, cascade |
| `stage_id` | uuid not null | fk stages, cascade; deve ser da mesma empresa |
| `marcacao` | text not null | `simulacao` \| `visita_agendada` \| `visita_realizada` (check) |
| `created_at` | timestamptz | |

Único: `(stage_id, marcacao)`. Uma etapa aceita mais de uma marcação.

### `funil_metas`

| Coluna | Tipo | Notas |
|---|---|---|
| `id` | uuid pk | |
| `empresa_id` | uuid not null | fk empresas, cascade |
| `mes` | date not null | sempre dia 1 (check) |
| `profile_id` | uuid | nulo = meta da loja |
| `vendas` | integer not null | maior que zero |
| `taxas` | jsonb not null default `{}` | só as taxas alteradas pelo gestor |
| `updated_at` | timestamptz | |

Único: `(empresa_id, mes, profile_id)` com `nulls not distinct`. Admin e quem tem
permissão de Analytics leem todas; o vendedor lê só a própria.

### `funil_conversas_mes` (pré-cálculo)

`conversation_id`, `empresa_id`, `mes`, com chave `(conversation_id, mes)` e índice
`(empresa_id, mes)`. Guarda as conversas em que o cliente falou em cada mês. O lead é obtido de
`chat_conversations` na leitura, porque o vínculo pode mudar. Sem acesso direto pelo cliente.

**Por quê:** contar direto em `chat_messages` levou de 6 a 21 segundos em uma loja grande.

- `pg_cron` a cada 10 minutos processa os últimos 30 minutos.
- Uma rotina de madrugada reprocessa 3 dias, para cobrir mensagens que chegaram atrasadas.
- Carga inicial dos últimos 6 meses, em lotes de 2 dias a cada minuto. O mês atual carrega logo;
  os anteriores, fora do horário comercial. Até o mês ficar completo, a tela mostra "Calculando histórico".
- Não usa trigger em `chat_messages`, para não arriscar o recebimento de mensagens.

### Colunas novas

- `task_types.sistema` (text, nulo): `visita` identifica o tipo sem depender do nome. A migration
  marca o tipo "Visita Cliente" mais antigo de cada empresa e cria nas que não têm.
- `tasks.visita_resultado` (text, nulo): `veio` | `nao_veio` (check).

## Leitura: função `funil_comercial(p_mes date, p_vendedor uuid default null)`

Retorna em um JSON os volumes por etapa, visitas agendadas e etapas não configuradas. Os 3 meses do
histórico usam a mesma função, só quando há meta, e ficam em cache por horas na tela. O cálculo do planejador fica no front, em funções puras.

É `security definer`, porque o vendedor não enxerga simulações feitas por colegas para leads dele.
Por isso, a própria função garante o acesso:

- obtém a empresa e o perfil por `auth.uid()`, nunca por parâmetro;
- **admin ou quem tem permissão de Analytics:** vê a loja, e pode filtrar por vendedor da empresa;
- **demais vendedores:** `p_vendedor` é sempre trocado pelo próprio usuário;
- `search_path` fixo e execução revogada de `anon` e `public`.

Só admin define metas e marcações.

**Meta de desempenho:** até 1 segundo na maior loja, conferida com `explain analyze`.

## Telas

### Central Geral

Bloco `FunilComercialCard` logo abaixo do cabeçalho, acima dos números atuais:

- seletor de mês;
- as 5 etapas com o volume e a taxa entre elas; no celular, na vertical;
- visitas agendadas e comparecimento, em texto menor;
- filtro por vendedor, para quem vê a loja.

Carrega separado do resto da página. Se falhar, mostra o erro e "Tentar novamente" só no bloco.

As dicas (`DashboardAlerts`) saem da tela, e os leads por etapa ocupam a largura toda. O cartão
"Total de Alertas" continua. **Já implementado junto com esta spec.**

### Funil da meta (`FunilMetaCard`)

Logo abaixo do funil, sem modal: campo "quer vender X carros", resultado recalculado ao digitar,
necessário por etapa com realizado e quanto falta, frase do gargalo, "Ajustar taxas" (em branco volta
ao automático) e seletor para metas por vendedor. Só admin edita.

### Analytics > Funil de Conversão

Nova seção acima do funil por pipeline: comparação dos últimos 6 meses e tabela por vendedor.
Quebra por origem do lead: `funil_comercial_detalhe(p_mes, p_dimensao)`, com as mesmas regras de
acesso, restrita a admin e a quem tem permissão de Analytics.

### Empresa > Leads > "Marcações do funil"

Lista as etapas por pipeline com as três marcações. O CRM sugere pelo nome (ex.: "Simular",
"Visita agendada", "Test-drive") e ignora negativas como "Visita não realizada". Sugestão não conta
até o gestor confirmar; há "Aceitar todas as sugestões". Mudar uma marcação recalcula também os
meses anteriores.

## Registro de visita

### Botão "Registrar visita"

No detalhe do lead (modal e página) e no cabeçalho da conversa. No chat, sem lead vinculado, fica
desabilitado com a explicação.

- **Vai visitar:** data e hora → tarefa pendente para o responsável pelo lead.
- **Já visitou:** data → tarefa `concluida`, com `completed_at` e `visita_resultado = 'veio'`.
- **Já existe visita em aberto para o lead:** abre a tarefa existente.
- Lead sem responsável: a tarefa fica com quem registrou.
- O card não muda de etapa.

### Confirmação depois do horário

Tarefa de visita com horário vencido mostra **Veio / Não veio / Remarcar** no lead, em Tarefas e na
Agenda.

| Resposta | Efeito |
|---|---|
| Veio | `concluida` + `veio` |
| Não veio | `cancelada` + `nao_veio` |
| Remarcar | `rescheduleTask`, que já registra o histórico |

Concluir a tarefa pelo caminho comum, sem resposta, vale como "veio".

### Ao marcar uma venda

Se o lead não tem visita realizada, o `SaleModal` pergunta "O cliente visitou a loja?": **Sim** (pede
a data, sugerindo a da venda), **Não** ou **Não sei**. A resposta não bloqueia a venda. "Sim" cria a
tarefa concluída ou conclui a que está em aberto. Se esse registro falhar, a venda continua salva e
aparece um aviso.

## Cuidados com dados existentes

Exigem o seu OK antes de alterar qualquer registro de cliente:

1. **Automações sem tipo:** algumas lojas criam a tarefa "Visita Agendada" sem o tipo "Visita
   Cliente". Elas não contam no funil e podem duplicar com o botão. Proposta: preencher o tipo.
2. **Nicho:** uma empresa ativa está como `loja_veiuclo` (erro de digitação) e 5 ativas estão sem
   nicho. Elas não verão o funil até a correção.
3. **Visitas antigas em aberto:** cerca de 125 tarefas vencidas. Ficam como estão, sem baixa
   automática; os botões de confirmação aparecem nelas.

## Limitações conhecidas

- Vendas não registradas no CRM não aparecem. Várias lojas ativas não marcam vendas.
- Conversas sem lead vinculado não contam.
- Apagar uma etapa remove as visitas e simulações que vinham dela no histórico.
- Trocar o responsável leva os números do lead para o novo vendedor, inclusive os de meses passados.

## Testes

- **Funções puras** (`tests/`, com `node:test`): cálculo reverso (20 → 60, 200, 400, 800), escolha
  da taxa, ritmo, gargalo, etapa não configurada e sugestão de marcação pelo nome.
- **SQL, em transação com rollback:** lead contado uma vez com F&I e etapa; virada de mês no fuso;
  `nao_veio` fora das visitas; vendedor sem acesso aos números de colegas; empresa isolada.
- **Conferência:** comparar com consultas diretas em 3 lojas de perfis diferentes.
- **Manual:** botão no lead e no chat, confirmação, venda e Central no computador e no celular.

## Entregas

1. **Coleta:** marcações, botão de visita, confirmação e pergunta na venda.
2. **Funil:** pré-cálculo, função, bloco na Central (volumes e taxas) e detalhe no Analytics.
3. **Meta:** planejador, ritmo, gargalo e metas por vendedor.

O acesso ao Supabase nesta sessão é só leitura: cada entrega traz o arquivo SQL para você aplicar
antes de publicar o front.
