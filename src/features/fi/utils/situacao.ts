import type { FiSimulacao, ResultadoSimulacao, TipoErro } from '../types'

export interface Selo {
  rotulo: string
  classe: string
}

const SELO_ERRO: Record<TipoErro, Selo> = {
  credencial: { rotulo: 'Senha recusada', classe: 'bg-red-100 text-red-700' },
  fora_do_horario: { rotulo: 'Fora do horário', classe: 'bg-amber-100 text-amber-800' },
  portal: { rotulo: 'Banco indisponível', classe: 'bg-gray-200 text-gray-700' },
  dados: { rotulo: 'Não simulado', classe: 'bg-red-100 text-red-700' },
  inesperado: { rotulo: 'Erro', classe: 'bg-red-100 text-red-700' },
  computador: { rotulo: 'Computador desconectado', classe: 'bg-amber-100 text-amber-800' }
}

/** Título e orientação que envolvem a mensagem literal do banco na caixa de erro.
 *  `somenteTitulo`: o título já diz tudo; a mensagem técnica do robô não aparece para o vendedor.
 *  Os tipos com `somenteTitulo` precisam acompanhar TIPOS_SO_TITULO em api_fi/app/simulacoes/mensagens.py. */
export const ORIENTACAO_ERRO: Record<TipoErro, { titulo: string; orientacao?: string; somenteTitulo?: boolean }> = {
  credencial: {
    titulo: 'Login ou senha recusados pelo banco (ou não cadastrados). Atualize em F&I › Credenciais dos bancos e faça novamente essa simulação.',
    somenteTitulo: true
  },
  fora_do_horario: {
    titulo: 'O banco não está atendendo agora.',
    orientacao: 'Tente novamente dentro do horário de atendimento do banco.'
  },
  portal: {
    titulo: 'O banco não respondeu a tempo. Aguarde alguns minutos e faça novamente essa simulação.',
    somenteTitulo: true
  },
  dados: {
    titulo: 'O banco não aceitou os dados da simulação.',
    orientacao: 'Confira CPF, placa, valor e entrada e simule de novo.'
  },
  inesperado: {
    titulo: 'Não foi possível concluir a simulação.',
    orientacao: 'Simule de novo. Se o erro continuar, avise o suporte do Aucta.'
  },
  computador: {
    titulo: 'Computador não conectado ao Aucta Agente, confirme a conexão e faça novamente essa simulação.',
    somenteTitulo: true
  }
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

export function seloDe(simulacao: FiSimulacao): Selo {
  if (simulacao.status === 'aguardando_codigo') return { rotulo: 'Informe o código', classe: 'bg-amber-100 text-amber-800' }
  if (emAndamento(simulacao)) return { rotulo: 'Simulando...', classe: 'bg-blue-100 text-blue-700' }
  if (simulacao.status === 'aguardando_versao') return { rotulo: 'Escolha a versão', classe: 'bg-amber-100 text-amber-800' }
  if (simulacao.status === 'cancelada') return { rotulo: 'Cancelada', classe: 'bg-gray-100 text-gray-600' }
  if (simulacao.status === 'erro') return SELO_ERRO[simulacao.erro_tipo ?? 'inesperado']
  const resultado = resultadoDe(simulacao)
  return resultado?.status === 'aprovado'
    ? { rotulo: 'Aprovado', classe: 'bg-green-100 text-green-700' }
    : { rotulo: 'Reprovado', classe: 'bg-red-100 text-red-700' }
}
