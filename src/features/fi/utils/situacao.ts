import type { FiSimulacao, ResultadoSimulacao, TipoErro } from '../types'

export interface Selo {
  rotulo: string
  classe: string
}

const SELO_ERRO: Record<TipoErro, Selo> = {
  credencial: { rotulo: 'Senha recusada', classe: 'bg-amber-100 text-amber-800' },
  cadastro: { rotulo: 'Cadastro da loja', classe: 'bg-amber-100 text-amber-800' },
  fora_do_horario: { rotulo: 'Fora do horário', classe: 'bg-amber-100 text-amber-800' },
  portal: { rotulo: 'Instabilidade', classe: 'bg-gray-200 text-gray-700' },
  dados: { rotulo: 'Não simulado', classe: 'bg-red-100 text-red-700' },
  inesperado: { rotulo: 'Erro', classe: 'bg-red-100 text-red-700' },
  computador: { rotulo: 'Computador desconectado', classe: 'bg-gray-200 text-gray-700' }
}

/** O grupo do erro (dados da simulação, cadastro da loja ou instabilidade) vai no título;
 *  a mensagem do robô diz o que fazer e o aviso do banco aparece embaixo.
 *  `somenteTitulo`: a frase técnica do robô não aparece; o aviso do banco, se houver, aparece. */
export const ORIENTACAO_ERRO: Record<TipoErro, { titulo: string; orientacao?: string; somenteTitulo?: boolean }> = {
  dados: {
    titulo: 'Não simulado por causa dos dados desta simulação (cliente, veículo ou valores).'
  },
  cadastro: {
    titulo: 'Não simulado por causa do cadastro da loja neste banco.',
    orientacao: 'Quem administra o F&I da loja precisa ajustar; os outros bancos não são afetados.'
  },
  credencial: {
    titulo: 'Cadastro da loja: login ou senha recusados pelo banco (ou não cadastrados). Atualize em F&I › Credenciais dos bancos e simule de novo.',
    somenteTitulo: true
  },
  portal: {
    titulo: 'Instabilidade no site do banco ou na internet. Não é problema nos dados nem no cadastro: aguarde alguns minutos e simule de novo.',
    somenteTitulo: true
  },
  computador: {
    titulo: 'Instabilidade na conexão da loja: o computador da loja não está conectado ao Aucta Agente. Confira se ele está ligado e com internet e simule de novo.',
    somenteTitulo: true
  },
  fora_do_horario: {
    titulo: 'O banco não está atendendo agora.',
    orientacao: 'Simule de novo dentro do horário de atendimento do banco.'
  },
  inesperado: {
    titulo: 'Não foi possível concluir a simulação.',
    orientacao: 'Simule de novo. Se o erro continuar, avise o suporte do Aucta.'
  }
}

const SEPARADOR_AVISO = ' | Tela do banco: '
const ROTULO_DE_BOTAO = /\s+(?:tentar novamente|cancelar|alterar n[uú]mero|continuar)\s*$/i
const CAPTCHA = /captcha/i
const ANALISE_PENDENTE = /an[aá]lise pendente|ainda n[aã]o foi conclu[ií]da/i
const LOGIN_RECUSADO =
  /usu[aá]rio e\/?ou senha inv[aá]lid|usu[aá]rio ou senha recusad|o safra n[aã]o concluiu o login/i
const CREDENCIAL_EXPIRADA =
  /credenciais encontram-se expiradas|^o safra n[aã]o abriu a [aá]rea logada$/i
const CELULAR_EM_USO = /celular em uso|celular.{0,60}outro cpf/i
// FALHA_INTERNET_LOJA em api_fi/app/simulacoes/mensagens.py.
const INTERNET_DA_LOJA = /internet do computador da loja falhou/i
const SELO_INTERNET_DA_LOJA: Selo = { rotulo: 'Internet da loja', classe: 'bg-gray-200 text-gray-700' }

/** O Omni não simulou: a etiqueta é "Não simulado" e o card mostra só a frase do banco. */
export function analisePendente(erro: string | null): boolean {
  return Boolean(erro && ANALISE_PENDENTE.test(erro))
}

/** Senha recusada gravada como instabilidade: o Safra escreve a frase fora do alerta que o robô lia. */
export function loginRecusado(erro: string | null): boolean {
  return Boolean(erro && LOGIN_RECUSADO.test(erro))
}

/** Senha vencida do Safra, inclusive a simulação que gravou só "não abriu a área logada". */
export function credencialExpirada(erro: string | null): boolean {
  return Boolean(erro && CREDENCIAL_EXPIRADA.test(erro))
}

/** O C6 avisou que o celular já pertence a outro CPF. A etiqueta é "Não simulado". */
export function celularEmUso(erro: string | null): boolean {
  return Boolean(erro && CELULAR_EM_USO.test(erro))
}

/** A simulação saiu pelo computador da loja e a internet dele caiu ou desviou o acesso ao banco.
 *  Continua gravada como instabilidade (repete uma vez), mas o card culpa a rede da loja. */
export function internetDaLoja(erro: string | null): boolean {
  return Boolean(erro && INTERNET_DA_LOJA.test(erro))
}

/** O vendedor não vê reCAPTCHA: o card fica só com o título de instabilidade. */
export function mencionaCaptcha(texto: string | null): boolean {
  return Boolean(texto && CAPTCHA.test(texto))
}

/** O worker grava "orientação | Tela do banco: aviso" (SEPARADOR_AVISO em api_fi/app/simulacoes/mensagens.py). */
export function partesDoErro(erro: string | null): { orientacao: string | null; avisoBanco: string | null } {
  if (!erro) return { orientacao: null, avisoBanco: null }
  const [orientacao, avisoBanco] = erro.split(SEPARADOR_AVISO)
  return { orientacao: orientacao || null, avisoBanco: avisoParaExibir(avisoBanco ?? null) }
}

/** Simulações já gravadas ainda trazem o nome dos botões do diálogo grudado na frase do banco.
 *  reCAPTCHA fica de fora: o vendedor vê só o título de instabilidade. */
function avisoParaExibir(aviso: string | null): string | null {
  if (!aviso || mencionaCaptcha(aviso)) return null
  let limpo = aviso.trim()
  let anterior = ''
  while (limpo && limpo !== anterior) {
    anterior = limpo
    limpo = limpo.replace(ROTULO_DE_BOTAO, '').trim()
  }
  return limpo || null
}

// 'aguardando_codigo' segue em andamento: o robô está no login do banco esperando o vendedor.
export const EM_ANDAMENTO = new Set(['pendente', 'processando', 'aguardando_codigo'])

export function emAndamento(simulacao: FiSimulacao): boolean {
  return EM_ANDAMENTO.has(simulacao.status)
}

export function resultadoDe(simulacao: FiSimulacao): ResultadoSimulacao | null {
  const r = simulacao.resultado
  return r && 'status' in r ? r : null
}

/** Alguns portais, como o do Pan, só mostram parcelas na simulação. */
export function temDetalhes(r: ResultadoSimulacao): boolean {
  return Boolean(
    r.taxa_mensal || r.taxa_anual || r.cet_mensal || r.cet_anual || r.primeiro_vencimento ||
      r.tabela_comercial || r.retorno || r.seguros.length || r.tarifas.length
  )
}

export function opcoesVersaoDe(simulacao: FiSimulacao): string[] {
  const r = simulacao.resultado
  return r && 'opcoes_versao' in r ? r.opcoes_versao : []
}

export function avisoCodigoDe(simulacao: FiSimulacao): string | null {
  const r = simulacao.resultado
  return r && 'aviso_codigo' in r ? r.aviso_codigo : null
}

/** O robô está parado no login esperando o código. Nem todo login do Itaú pede. */
export function pedindoCodigo(simulacao: FiSimulacao): boolean {
  if (simulacao.status === 'aguardando_codigo') return true
  const r = simulacao.resultado
  return simulacao.status === 'processando' && !!r && 'aviso_codigo' in r && !('status' in r)
}

export function seloDe(simulacao: FiSimulacao): Selo {
  if (pedindoCodigo(simulacao)) return { rotulo: 'Informe o código', classe: 'bg-amber-100 text-amber-800' }
  if (emAndamento(simulacao)) return { rotulo: 'Simulando...', classe: 'bg-blue-100 text-blue-700' }
  if (simulacao.status === 'aguardando_versao') return { rotulo: 'Escolha a versão', classe: 'bg-amber-100 text-amber-800' }
  if (simulacao.status === 'cancelada') return { rotulo: 'Cancelada', classe: 'bg-gray-100 text-gray-600' }
  if (simulacao.status === 'erro') {
    if (loginRecusado(simulacao.erro) || credencialExpirada(simulacao.erro)) return SELO_ERRO.credencial
    if (analisePendente(simulacao.erro) || celularEmUso(simulacao.erro)) return SELO_ERRO.dados
    if (internetDaLoja(simulacao.erro)) return SELO_INTERNET_DA_LOJA
    return SELO_ERRO[simulacao.erro_tipo ?? 'inesperado']
  }
  const resultado = resultadoDe(simulacao)
  return resultado?.status === 'aprovado'
    ? { rotulo: 'Aprovado', classe: 'bg-green-100 text-green-700' }
    : { rotulo: 'Reprovado', classe: 'bg-red-100 text-red-700' }
}
