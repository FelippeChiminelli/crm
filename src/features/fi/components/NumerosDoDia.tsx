import { ArrowPathIcon, CheckCircleIcon, DocumentTextIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import type { LoteSimulacao } from '../hooks/useSimulacoes'
import { resumoDoDia } from '../utils/resumoDia'

const CARTOES = [
  { chave: 'simulacoes', rotulo: 'Simulações hoje', icone: DocumentTextIcon, cor: 'bg-primary-50 text-primary-500' },
  { chave: 'aprovadas', rotulo: 'Com aprovação', icone: CheckCircleIcon, cor: 'bg-green-50 text-green-600' },
  { chave: 'simulando', rotulo: 'Bancos respondendo', icone: ArrowPathIcon, cor: 'bg-blue-50 text-blue-600' },
  { chave: 'erros', rotulo: 'Bancos com erro', icone: ExclamationTriangleIcon, cor: 'bg-red-50 text-red-600' }
] as const

/** Quatro números das simulações de hoje, atualizados junto com a lista ao vivo. */
export function NumerosDoDia({ lotes }: { lotes: LoteSimulacao[] }) {
  const resumo = resumoDoDia(lotes)
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {CARTOES.map(({ chave, rotulo, icone: Icone, cor }) => (
        <div key={chave} className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-4">
          <span className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl ${cor}`}>
            <Icone className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-bold leading-none text-gray-900">{resumo[chave]}</p>
            <p className="mt-1 text-xs text-gray-500">{rotulo}</p>
          </div>
        </div>
      ))}
    </div>
  )
}
