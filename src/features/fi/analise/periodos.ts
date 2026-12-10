import { getDaysAgoLocalDateString, getLocalDateString, getTodayLocalDateString } from '../../../utils/dateHelpers'
import type { PeriodoAnalise } from './tipos'

export interface AtalhoPeriodo {
  chave: string
  rotulo: string
  periodo: () => PeriodoAnalise
}

function ultimosDias(dias: number): PeriodoAnalise {
  return { inicio: getDaysAgoLocalDateString(dias - 1), fim: getTodayLocalDateString() }
}

function mesAtual(): PeriodoAnalise {
  const hoje = new Date()
  return { inicio: getLocalDateString(new Date(hoje.getFullYear(), hoje.getMonth(), 1)), fim: getTodayLocalDateString() }
}

export const ATALHOS: AtalhoPeriodo[] = [
  { chave: 'hoje', rotulo: 'Hoje', periodo: () => ultimosDias(1) },
  { chave: '7d', rotulo: '7 dias', periodo: () => ultimosDias(7) },
  { chave: '30d', rotulo: '30 dias', periodo: () => ultimosDias(30) },
  { chave: 'mes', rotulo: 'Mês atual', periodo: mesAtual }
]

export const ATALHO_PADRAO = '7d'

/** Aprovados sobre as respostas do banco: erro de robô não é recusa e não derruba a taxa. */
export function taxaAprovacao(aprovadas: number, reprovadas: number): number | null {
  const respondidas = aprovadas + reprovadas
  return respondidas > 0 ? (aprovadas / respondidas) * 100 : null
}

export function formatarTaxa(taxa: number | null): string {
  return taxa === null ? '—' : `${taxa.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`
}

/** '2026-12-10' -> '10/12'. */
export function diaCurto(iso: string): string {
  const [, mes, dia] = iso.split('-')
  return `${dia}/${mes}`
}
