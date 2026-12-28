import type { Task } from '../types'
import { isOverdueLocal } from './date'

const APP_TIMEZONE = 'America/Sao_Paulo'

export const STATUS_VISITA_ABERTA = ['pendente', 'em_andamento', 'atrasada'] as const

type TarefaVisita = Pick<Task, 'status' | 'due_date' | 'due_time' | 'task_type'>

/** Tarefa ainda sem desfecho. */
export function visitaEmAberto(task: Pick<Task, 'status'>): boolean {
  return (STATUS_VISITA_ABERTA as readonly string[]).includes(task.status)
}

/** Visita em aberto cujo horário já passou: falta dizer se o cliente veio. */
export function visitaPrecisaConfirmar(task: TarefaVisita, agora: Date = new Date()): boolean {
  return task.task_type?.sistema === 'visita'
    && visitaEmAberto(task)
    && isOverdueLocal(task.due_date, task.due_time, agora)
}

/** Dia de hoje (YYYY-MM-DD) no fuso do app. */
export function hojeLocal(agora: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: APP_TIMEZONE }).format(agora)
}

/** Dia em que a visita aconteceu: o agendado, ou hoje se o cliente veio antes (ou não havia data). */
export function dataDaVisita(dueDate: string | null | undefined, hoje: string): string {
  const agendada = dueDate?.slice(0, 10)
  return agendada && agendada <= hoje ? agendada : hoje
}

export function tituloVisita(leadName: string): string {
  return `Visita - ${leadName.trim() || 'Cliente'}`
}
