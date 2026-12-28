import { useState } from 'react'
import type { Task } from '../../types'
import { useToastContext } from '../../contexts/ToastContext'
import { confirmarVisita } from '../../services/visitaService'

interface VisitaRespostasProps {
  visita: Task
  onRespondida: () => void | Promise<void>
  onRemarcar: () => void
}

const BOTAO = 'px-2.5 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-50'

/** Botões Veio / Não veio / Remarcar de uma visita em aberto. */
export function VisitaRespostas({ visita, onRespondida, onRemarcar }: VisitaRespostasProps) {
  const { showSuccess, showError } = useToastContext()
  const [salvando, setSalvando] = useState(false)

  const responder = async (veio: boolean) => {
    setSalvando(true)
    try {
      await confirmarVisita(visita, veio)
      showSuccess(veio ? 'Visita confirmada' : 'Registrado que o cliente não veio')
      await onRespondida()
    } catch (err) {
      console.error('Erro ao confirmar visita:', err)
      showError('Erro ao confirmar visita', 'Tente novamente.')
    } finally {
      setSalvando(false)
    }
  }

  return (
    // As listas abrem a tarefa ao clicar na linha
    <div className="flex flex-wrap gap-1.5" onClick={e => e.stopPropagation()}>
      <button type="button" disabled={salvando} onClick={() => responder(true)} className={`${BOTAO} bg-green-600 border-green-600 text-white hover:bg-green-700`}>
        Veio
      </button>
      <button type="button" disabled={salvando} onClick={() => responder(false)} className={`${BOTAO} bg-white border-red-300 text-red-600 hover:bg-red-50`}>
        Não veio
      </button>
      <button type="button" disabled={salvando} onClick={onRemarcar} className={`${BOTAO} bg-white border-gray-300 text-gray-700 hover:bg-gray-50`}>
        Remarcar
      </button>
    </div>
  )
}
