import type { FiSimulacao } from '../types'
import { itensResumo, type ItemResumo } from '../utils/resumoNegociacao'

const CLASSE_TOM: Record<NonNullable<ItemResumo['tom']>, string> = {
  verde: 'text-green-700',
  primario: 'text-primary-700'
}

export function ResumoVeiculo({ simulacoes }: { simulacoes: FiSimulacao[] }) {
  const itens = itensResumo(simulacoes)
  if (!itens.length) return null

  return (
    <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
      {itens.map(({ rotulo, valor, tom }) => (
        <div key={rotulo} className="min-w-0">
          <dt className="text-xs text-gray-500">{rotulo}</dt>
          <dd className={`truncate font-semibold ${tom ? CLASSE_TOM[tom] : 'text-gray-900'}`} title={valor}>
            {valor}
          </dd>
        </div>
      ))}
    </dl>
  )
}
