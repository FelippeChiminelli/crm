import type { FiSimulacao } from '../types'
import { moeda } from './formatacao'
import { resultadoDe } from './situacao'

export interface ItemResumo {
  rotulo: string
  valor: string
  tom?: 'verde' | 'primario'
}

/** Veículo, valor, entrada e valor desejado da negociação, comuns a todos os bancos do lote. */
export function itensResumo(simulacoes: FiSimulacao[]): ItemResumo[] {
  const negociacao = simulacoes[0]?.entrada.negociacao
  if (!negociacao) return []
  const modelo = simulacoes.map((s) => resultadoDe(s)?.veiculo).find(Boolean)
  return [
    { rotulo: 'Veículo', valor: modelo ? `${modelo} · ${negociacao.placa}` : negociacao.placa },
    { rotulo: 'Valor do veículo', valor: moeda(negociacao.valor_veiculo) },
    { rotulo: 'Entrada do cliente', valor: negociacao.entrada ? moeda(negociacao.entrada) : 'Mínima do banco', tom: 'verde' },
    // Sem entrada informada cada banco aplica a sua mínima, então o valor desejado varia por banco.
    {
      rotulo: 'Valor desejado',
      valor: negociacao.entrada ? moeda(Number(negociacao.valor_veiculo) - Number(negociacao.entrada)) : 'Conforme o banco',
      tom: 'primario'
    }
  ]
}
