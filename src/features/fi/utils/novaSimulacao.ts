import type { LoteSimulacao } from '../hooks/useSimulacoes'
import type { Negociacao } from '../types'

/**
 * Estado de navegação para abrir a Simulação Rápida repetindo os dados de um lote.
 * A versão escolhida vale para o carro daquela simulação; numa nova, o banco pergunta de novo se precisar.
 */
export function estadoNovaSimulacao(lote: LoteSimulacao | undefined): { negociacao: Negociacao } | undefined {
  const negociacao = lote?.simulacoes[0]?.entrada.negociacao
  if (!negociacao) return undefined
  const { versao: _versao, ...resto } = negociacao
  return { negociacao: resto }
}
