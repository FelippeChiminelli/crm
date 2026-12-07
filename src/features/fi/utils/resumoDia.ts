import type { LoteSimulacao } from '../hooks/useSimulacoes'
import { emAndamento, resultadoDe } from './situacao'

export interface ResumoDia {
  simulacoes: number
  aprovadas: number
  simulando: number
  erros: number
}

const deHoje = (iso: string, hoje: string) => new Date(iso).toDateString() === hoje

/** Números das simulações criadas hoje: lotes feitos, lotes com algum banco aprovando, bancos ainda respondendo e bancos com erro. */
export function resumoDoDia(lotes: LoteSimulacao[], agora = new Date()): ResumoDia {
  const hoje = agora.toDateString()
  const doDia = lotes.filter((l) => deHoje(l.criadoEm, hoje))
  const simulacoes = doDia.flatMap((l) => l.simulacoes)
  return {
    simulacoes: doDia.length,
    aprovadas: doDia.filter((l) => l.simulacoes.some((s) => resultadoDe(s)?.status === 'aprovado')).length,
    simulando: simulacoes.filter(emAndamento).length,
    erros: simulacoes.filter((s) => s.status === 'erro').length
  }
}
