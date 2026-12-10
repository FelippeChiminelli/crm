import type { FiSimulacao, ResultadoSimulacao, TipoErro } from '../types'

export interface Selo {
  rotulo: string
  classe: string
}

const SELO_ERRO: Record<TipoErro, Selo> = {
  credencial: { rotulo: 'Dados inválidos', classe: 'bg-red-100 text-red-700' },
  fora_do_horario: { rotulo: 'Fora do horário', classe: 'bg-amber-100 text-amber-800' },
  portal: { rotulo: 'Banco indisponível', classe: 'bg-gray-200 text-gray-700' },
  dados: { rotulo: 'Não simulado', classe: 'bg-red-100 text-red-700' },
  inesperado: { rotulo: 'Erro', classe: 'bg-red-100 text-red-700' },
  computador: { rotulo: 'Computador desconectado', classe: 'bg-amber-100 text-amber-800' }
}

/** Título e orientação que envolvem a mensagem literal do banco na caixa de erro. */
export const ORIENTACAO_ERRO: Record<TipoErro, { titulo: string; orientacao: string }> = {
  credencial: {
    titulo: 'Dados inválidos: confira suas credenciais do banco.',
    orientacao: 'Corrija usuário e senha em Meu Perfil › Credenciais dos bancos e simule de novo.'
  },
  fora_do_horario: {
    titulo: 'O banco não está atendendo agora.',
    orientacao: 'Tente novamente dentro do horário de atendimento do banco.'
  },
  portal: {
    titulo: 'O portal do banco não respondeu.',
    orientacao: 'Pode ser instabilidade do banco. Aguarde alguns minutos e simule de novo.'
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
    titulo: 'O computador da loja não está conectado.',
    orientacao: 'Os bancos só aceitam simulações pela internet da loja. Ligue o computador com o Aucta Agente ou instale-o em F&I › Conexão do computador.'
  }
}

export const EM_ANDAMENTO = new Set(['pendente', 'processando'])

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

export function seloDe(simulacao: FiSimulacao): Selo {
  if (emAndamento(simulacao)) return { rotulo: 'Simulando...', classe: 'bg-blue-100 text-blue-700' }
  if (simulacao.status === 'aguardando_versao') return { rotulo: 'Escolha a versão', classe: 'bg-amber-100 text-amber-800' }
  if (simulacao.status === 'cancelada') return { rotulo: 'Cancelada', classe: 'bg-gray-100 text-gray-600' }
  if (simulacao.status === 'erro') return SELO_ERRO[simulacao.erro_tipo ?? 'inesperado']
  const resultado = resultadoDe(simulacao)
  return resultado?.status === 'aprovado'
    ? { rotulo: 'Aprovado', classe: 'bg-green-100 text-green-700' }
    : { rotulo: 'Reprovado', classe: 'bg-red-100 text-red-700' }
}
