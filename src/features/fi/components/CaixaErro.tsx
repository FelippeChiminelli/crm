import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import type { FiSimulacao } from '../types'
import { ORIENTACAO_ERRO, mencionaCaptcha, partesDoErro } from '../utils/situacao'

/** Grupo do erro no título, o que o vendedor deve fazer em destaque e o aviso literal do banco embaixo. */
export function CaixaErro({ simulacao }: { simulacao: FiSimulacao }) {
  const { titulo, orientacao, somenteTitulo } = ORIENTACAO_ERRO[simulacao.erro_tipo ?? 'inesperado']
  const partes = partesDoErro(simulacao.erro)

  return (
    <div
      className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm"
      title={somenteTitulo && !mencionaCaptcha(simulacao.erro) ? simulacao.erro ?? undefined : undefined}
    >
      <div className="flex items-start gap-2">
        <ExclamationTriangleIcon className="w-5 h-5 text-red-500 flex-shrink-0" />
        <div className="space-y-1">
          <p className="text-red-800">{titulo}</p>
          {!somenteTitulo && partes.orientacao && !mencionaCaptcha(partes.orientacao) && (
            <p className="font-semibold text-red-700">{partes.orientacao}</p>
          )}
          {partes.avisoBanco && (
            <p className="text-sm text-red-700">
              <span className="font-medium">Mensagem do banco:</span> {partes.avisoBanco}
            </p>
          )}
          {orientacao && <p className="text-red-700/80 text-xs">{orientacao}</p>}
        </div>
      </div>
    </div>
  )
}
