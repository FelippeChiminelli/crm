import type { Task } from '../../types'
import { visitaPrecisaConfirmar } from '../../utils/visita'
import { VisitaRespostas } from './VisitaRespostas'

interface VisitaConfirmacaoProps {
  task: Task
  onRespondida: () => void | Promise<void>
  onRemarcar: () => void
  className?: string
}

/** Pergunta se o cliente veio. Só aparece em tarefa de visita com o horário vencido. */
export function VisitaConfirmacao({ task, onRespondida, onRemarcar, className = '' }: VisitaConfirmacaoProps) {
  if (!visitaPrecisaConfirmar(task)) return null

  return (
    <div className={`rounded-lg border border-teal-200 bg-teal-50 p-2 ${className}`}>
      <p className="mb-1.5 text-xs font-medium text-teal-800">O cliente veio?</p>
      <VisitaRespostas visita={task} onRespondida={onRespondida} onRemarcar={onRemarcar} />
    </div>
  )
}
