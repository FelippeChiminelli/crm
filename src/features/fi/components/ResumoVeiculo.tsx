import type { FiSimulacao } from '../types'
import { moeda } from '../utils/formatacao'
import { resultadoDe } from '../utils/situacao'

/** Veículo, valor e entrada da negociação, comuns a todos os bancos do lote. */
export function ResumoVeiculo({ simulacoes }: { simulacoes: FiSimulacao[] }) {
  const negociacao = simulacoes[0]?.entrada.negociacao
  if (!negociacao) return null
  const modelo = simulacoes.map((s) => resultadoDe(s)?.veiculo).find(Boolean)

  const itens: [string, string, string?][] = [
    ['Veículo', modelo ? `${modelo} · ${negociacao.placa}` : negociacao.placa],
    ['Valor do veículo', moeda(negociacao.valor_veiculo)],
    ['Entrada do cliente', negociacao.entrada ? moeda(negociacao.entrada) : 'Mínima do banco', 'text-green-700']
  ]

  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
      {itens.map(([rotulo, valor, classe]) => (
        <div key={rotulo} className="min-w-0">
          <dt className="text-xs text-gray-500">{rotulo}</dt>
          <dd className={`truncate font-semibold ${classe ?? 'text-gray-900'}`} title={valor}>
            {valor}
          </dd>
        </div>
      ))}
    </dl>
  )
}
