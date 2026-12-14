import { useState } from 'react'
import { ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import { useToastContext } from '../../../contexts/ToastContext'
import type { FiSimulacao } from '../types'
import { urlDaCaptura } from '../services/fiService'
import { ORIENTACAO_ERRO, partesDoErro } from '../utils/situacao'

/** Grupo do erro no título, o que o vendedor deve fazer em destaque e o aviso literal do banco embaixo. */
export function CaixaErro({ simulacao }: { simulacao: FiSimulacao }) {
  const { showError } = useToastContext()
  const [abrindo, setAbrindo] = useState(false)
  const { titulo, orientacao, somenteTitulo } = ORIENTACAO_ERRO[simulacao.erro_tipo ?? 'inesperado']
  const partes = partesDoErro(simulacao.erro)

  const verTela = async () => {
    if (!simulacao.captura) return
    // A aba abre antes do link, senão o navegador bloqueia como popup depois da espera.
    const aba = window.open('', '_blank', 'noopener')
    setAbrindo(true)
    try {
      const url = await urlDaCaptura(simulacao.captura)
      if (aba) aba.location.href = url
    } catch (err) {
      aba?.close()
      showError('Não abri a tela do banco', err instanceof Error ? err.message : '')
    } finally {
      setAbrindo(false)
    }
  }

  return (
    <div
      className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm"
      title={somenteTitulo ? simulacao.erro ?? undefined : undefined}
    >
      <div className="flex items-start gap-2">
        <ExclamationTriangleIcon className="w-5 h-5 text-red-500 flex-shrink-0" />
        <div className="space-y-1">
          <p className="text-red-800">{titulo}</p>
          {!somenteTitulo && partes.orientacao && <p className="font-semibold text-red-700">{partes.orientacao}</p>}
          {!somenteTitulo && partes.avisoBanco && (
            <p className="text-xs text-red-700/90">
              <span className="font-medium">Mensagem do banco:</span> {partes.avisoBanco}
            </p>
          )}
          {orientacao && <p className="text-red-700/80 text-xs">{orientacao}</p>}
          {simulacao.captura && (
            <button type="button" onClick={verTela} disabled={abrindo} className="text-xs font-medium text-red-700 underline disabled:opacity-60">
              {abrindo ? 'Abrindo...' : 'Ver a tela do banco'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
