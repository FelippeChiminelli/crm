import type { Task } from '../types'
import { isOverdueLocal } from './date'
import { hojeLocal } from './visita'

export type SituacaoPrazo = 'atrasada' | 'vence_hoje' | null

/** Situação de uma tarefa em aberto; null quando já terminou, não tem prazo ou vence depois. */
export function situacaoDoPrazo(tarefa: Pick<Task, 'status' | 'due_date' | 'due_time'>, agora: Date = new Date()): SituacaoPrazo {
  if (tarefa.status === 'concluida' || tarefa.status === 'cancelada') return null
  // O status gravado pode demorar a virar "atrasada"; o prazo é que manda
  if (tarefa.status === 'atrasada' || isOverdueLocal(tarefa.due_date, tarefa.due_time, agora)) return 'atrasada'
  return tarefa.due_date?.slice(0, 10) === hojeLocal(agora) ? 'vence_hoje' : null
}
