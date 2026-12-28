import { useState } from 'react'
import { MapPinIcon } from '@heroicons/react/24/outline'
import { useIsLojaVeiculo } from '../../hooks/useIsLojaVeiculo'
import { RegistrarVisitaModal } from './RegistrarVisitaModal'

interface RegistrarVisitaButtonProps {
  leadId?: string
  leadName: string
  onRegistrada?: () => void | Promise<void>
  /** Tamanho do texto e margem lateral, para acompanhar os botões vizinhos. */
  tamanho?: string
}

export function RegistrarVisitaButton({ leadId, leadName, onRegistrada, tamanho = 'text-xs sm:px-2.5' }: RegistrarVisitaButtonProps) {
  const isLojaVeiculo = useIsLojaVeiculo()
  const [aberto, setAberto] = useState(false)
  if (!isLojaVeiculo) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        disabled={!leadId}
        title={leadId ? 'Registrar visita' : 'Vincule esta conversa a um lead para registrar a visita'}
        className={`flex flex-shrink-0 items-center gap-1 rounded-lg bg-teal-600 p-2 font-medium text-white transition-colors hover:bg-teal-700 disabled:cursor-not-allowed disabled:opacity-50 sm:py-1.5 ${tamanho}`}
      >
        <MapPinIcon className="h-4 w-4" />
        <span className="hidden sm:inline">Visita</span>
      </button>
      {aberto && leadId && (
        <RegistrarVisitaModal leadId={leadId} leadName={leadName} onClose={() => setAberto(false)} onRegistrada={onRegistrada} />
      )}
    </>
  )
}
