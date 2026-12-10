import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import type { FiSimulacao } from '../types'
import { ORIENTACAO_ERRO } from '../utils/situacao'

/** Categoria do erro, mensagem literal do banco em destaque e o que o vendedor deve fazer. */
export function CaixaErro({ simulacao }: { simulacao: FiSimulacao }) {
  const { titulo, orientacao, somenteTitulo } = ORIENTACAO_ERRO[simulacao.erro_tipo ?? 'inesperado']

  return (
    <div
      className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm"
      title={somenteTitulo ? simulacao.erro ?? undefined : undefined}
    >
      <div className="flex items-start gap-2">
        <ExclamationTriangleIcon className="w-5 h-5 text-red-500 flex-shrink-0" />
        <div className="space-y-1">
          <p className="text-red-800">{titulo}</p>
          {simulacao.erro && !somenteTitulo && <p className="font-semibold text-red-700">{simulacao.erro}</p>}
          {orientacao && <p className="text-red-700/80 text-xs">{orientacao}</p>}
        </div>
      </div>
    </div>
  )
}
