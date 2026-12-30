import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { ComputerDesktopIcon } from '@heroicons/react/24/outline'
import { useEscapeKey } from '../../../../hooks/useEscapeKey'
import { TEXTO_MODAL_AGENTE_DESCONECTADO } from '../../utils/avisoAgente'

interface ModalAgenteDesconectadoProps {
  aberto: boolean
  onContinuar: () => void
  onCancelar: () => void
}

/** Avisa que o computador da loja está desconectado e pergunta se a simulação segue mesmo assim. */
export function ModalAgenteDesconectado({ aberto, onContinuar, onCancelar }: ModalAgenteDesconectadoProps) {
  const navigate = useNavigate()
  useEscapeKey(aberto, onCancelar)
  if (!aberto) return null

  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black bg-opacity-50 p-4">
      <button type="button" className="absolute inset-0 cursor-default" aria-label="Fechar" onClick={onCancelar} />
      <div className="relative w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-amber-100">
          <ComputerDesktopIcon className="h-6 w-6 text-amber-700" />
        </div>
        <h2 className="mb-2 text-center text-lg font-semibold text-gray-900">{TEXTO_MODAL_AGENTE_DESCONECTADO.titulo}</h2>
        <p className="mb-6 text-center text-sm text-gray-600">{TEXTO_MODAL_AGENTE_DESCONECTADO.mensagem}</p>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={onContinuar}
            className="w-full rounded-lg bg-primary-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-600"
          >
            Continuar
          </button>
          <button
            type="button"
            onClick={() => navigate('/fi/conexao')}
            className="w-full rounded-lg border border-primary-500 px-4 py-2.5 text-sm font-semibold text-primary-600 hover:bg-primary-50"
          >
            Conectar
          </button>
          <button
            type="button"
            onClick={onCancelar}
            className="w-full rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>,
    document.body
  )
}
