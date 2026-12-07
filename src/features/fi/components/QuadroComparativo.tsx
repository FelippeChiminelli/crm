import { ScaleIcon } from '@heroicons/react/24/outline'
import type { FiSimulacao } from '../types'
import { aprovadasPorParcela, linhasComparativo } from '../utils/comparativo'
import { moeda, percentual } from '../utils/formatacao'
import { Bloco } from './layout/Pagina'
import { LogoBanco } from './LogoBanco'

interface QuadroComparativoProps {
  simulacoes: FiSimulacao[]
  nomeBanco: (codigo: string) => string
}

/** Parcelas dos bancos aprovados lado a lado; a menor de cada prazo fica destacada. */
export function QuadroComparativo({ simulacoes, nomeBanco }: QuadroComparativoProps) {
  const aprovadas = aprovadasPorParcela(simulacoes)
  if (aprovadas.length < 2) return null
  const linhas = linhasComparativo(aprovadas)

  return (
    <Bloco icone={ScaleIcon} titulo="Comparativo de parcelas" descricao="A menor parcela de cada prazo aparece em verde.">
      <div className="overflow-x-auto">
        <table className="w-full min-w-max text-sm">
          <thead>
            <tr className="border-b border-gray-200">
              <th className="py-2 pr-4 text-left text-xs font-semibold text-gray-500">Prazo</th>
              {aprovadas.map(({ simulacao }) => (
                <th key={simulacao.id} className="px-3 py-2 text-right">
                  <span className="inline-flex items-center gap-2 font-semibold text-gray-900">
                    <LogoBanco codigo={simulacao.banco} nome={nomeBanco(simulacao.banco)} tamanho="sm" />
                    {nomeBanco(simulacao.banco)}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {linhas.map(({ prazo, valores, menor }) => (
              <tr key={prazo} className="border-b border-gray-100">
                <td className="py-2 pr-4 font-semibold text-gray-800">{prazo}x</td>
                {valores.map((valor, i) => (
                  <td
                    key={aprovadas[i].simulacao.id}
                    className={`px-3 py-2 text-right ${valor !== null && valor === menor ? 'bg-green-50 font-semibold text-green-700' : 'text-gray-700'}`}
                  >
                    {valor === null ? '—' : moeda(valor)}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td className="py-2 pr-4 text-xs text-gray-500">Taxa a.m.</td>
              {aprovadas.map(({ simulacao, resultado }) => (
                <td key={simulacao.id} className="px-3 py-2 text-right text-xs text-gray-500">
                  {percentual(resultado.taxa_mensal)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Bloco>
  )
}
