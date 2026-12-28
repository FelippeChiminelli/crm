import { hojeLocal } from './visita'

/** Retorno da função `funil_comercial` do banco. */
export interface FunilComercial {
  mes: string
  /** Enxerga a loja toda e pode filtrar por vendedor */
  ve_loja: boolean
  volumes: {
    leads: number
    conversas: number
    simulacoes: number
    visitas_agendadas: number
    visitas: number
    vendas: number
  }
  /** O pré-cálculo de conversas já cobre o mês inteiro */
  conversas_prontas: boolean
  simulacoes_configuradas: boolean
  vendedores: { id: string; nome: string | null }[]
}

export type EtapaFunilId = 'leads' | 'conversas' | 'simulacoes' | 'visitas' | 'vendas'
export type SituacaoEtapa = 'ok' | 'nao_configurada' | 'calculando'

export interface EtapaFunil {
  id: EtapaFunilId
  nome: string
  total: number
  situacao: SituacaoEtapa
  /** Volume desta etapa ÷ volume da anterior; null quando não dá para calcular */
  taxa: number | null
}

export const ETAPAS_FUNIL: { id: EtapaFunilId; nome: string }[] = [
  { id: 'leads', nome: 'Leads' },
  { id: 'conversas', nome: 'Conversas' },
  { id: 'simulacoes', nome: 'Simulações' },
  { id: 'visitas', nome: 'Visitas' },
  { id: 'vendas', nome: 'Vendas' }
]

/** A carga inicial de conversas cobre o mês atual e os 5 anteriores. */
const MESES_DISPONIVEIS = 6

function dividir(parte: number, todo: number): number | null {
  return todo > 0 ? parte / todo : null
}

function situacaoDaEtapa(id: EtapaFunilId, funil: FunilComercial): SituacaoEtapa {
  if (id === 'conversas' && !funil.conversas_prontas) return 'calculando'
  if (funil.volumes[id] > 0) return 'ok'
  // Visitas vêm das tarefas de visita, que toda loja tem: zero é zero, sem exigir marcação
  if (id === 'simulacoes' && !funil.simulacoes_configuradas) return 'nao_configurada'
  return 'ok'
}

export function montarEtapas(funil: FunilComercial): EtapaFunil[] {
  return ETAPAS_FUNIL.map((etapa, i) => {
    const total = funil.volumes[etapa.id]
    const situacao = situacaoDaEtapa(etapa.id, funil)
    const anterior = ETAPAS_FUNIL[i - 1]
    const calculavel = anterior && situacao === 'ok' && situacaoDaEtapa(anterior.id, funil) === 'ok'
    return {
      ...etapa,
      total,
      situacao,
      taxa: calculavel ? dividir(total, funil.volumes[anterior.id]) : null
    }
  })
}

/** Realizadas ÷ agendadas no mês; null sem nenhuma realizada, pois pode só faltar confirmar. */
export function comparecimento({ visitas, visitas_agendadas }: FunilComercial['volumes']): number | null {
  return visitas > 0 ? dividir(visitas, visitas_agendadas) : null
}

/** 0.333 vira "33%"; abaixo de 10% mantém uma casa ("1,2%"). */
export function formatarTaxa(taxa: number | null): string {
  if (taxa === null) return '—'
  return taxa.toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: taxa < 0.1 ? 1 : 0 })
}

/** "2026-12-01" vira "Dezembro de 2026". */
export function nomeDoMes(mes: string): string {
  const nome = new Date(`${mes}T00:00:00Z`).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' })
  return nome[0].toUpperCase() + nome.slice(1)
}

/** Meses (YYYY-MM-01) para o seletor, do atual para trás. */
export function mesesDoFunil(agora: Date = new Date()): { valor: string; nome: string }[] {
  const [ano, mes] = hojeLocal(agora).split('-').map(Number)
  return Array.from({ length: MESES_DISPONIVEIS }, (_, i) => {
    const valor = new Date(Date.UTC(ano, mes - 1 - i, 1)).toISOString().slice(0, 10)
    return { valor, nome: nomeDoMes(valor) }
  })
}
