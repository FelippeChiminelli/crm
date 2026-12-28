import { ETAPAS_FUNIL, montarEtapas, type EtapaFunil, type EtapaFunilId, type FunilComercial } from './funilComercial'
import { hojeLocal } from './visita'

/** Passagem identificada pela etapa de destino: `visitas` é simulação → visita. */
export type PassagemId = Exclude<EtapaFunilId, 'leads'>
export type TaxasManuais = Partial<Record<PassagemId, number>>
export type OrigemEtapa = 'meta' | 'historico' | 'estimativa'
export type OrigemTaxa = 'padrao' | 'historico' | 'gestor'

export interface EtapaMeta {
  id: EtapaFunilId
  nome: string
  necessario: number
  origem: OrigemEtapa
  /** Conversão da etapa anterior para esta; null em leads */
  taxa: number | null
  /** `historico` só quando as duas etapas da passagem têm histórico; null em leads */
  origemTaxa: OrigemTaxa | null
}

const ORDEM = ETAPAS_FUNIL.map(etapa => etapa.id)

/** Usadas só onde a loja ainda não tem registro suficiente. */
const TAXAS_PADRAO: Record<PassagemId, number> = { conversas: 0.5, simulacoes: 0.5, visitas: 0.3, vendas: 1 / 3 }

const MIN_VENDAS_HISTORICO = 5
const MIN_REGISTROS_HISTORICO = 30

/** Quantos registros a loja faz por venda, somando os meses; null quando o histórico é fraco. */
function porVendaNoHistorico(id: EtapaFunilId, meses: EtapaFunil[][]): number | null {
  if (meses.length === 0) return null
  const soma = (etapa: EtapaFunilId) => meses.reduce((s, m) => s + (m.find(e => e.id === etapa)?.total ?? 0), 0)
  if (meses.some(m => m.find(e => e.id === id)?.situacao !== 'ok')) return null
  const total = soma(id)
  const vendas = soma('vendas')
  if (vendas < MIN_VENDAS_HISTORICO || total < MIN_REGISTROS_HISTORICO || total < vendas) return null
  return total / vendas
}

/**
 * Quanto fazer em cada etapa para chegar à meta de vendas.
 *
 * Cada etapa parte do que a loja faz por venda, e não do encadeamento das taxas: assim uma etapa
 * com pouco registro (ex.: visitas) não distorce as que têm histórico bom (ex.: leads).
 * Taxas alteradas pelo gestor recalculam aquela passagem e todas as etapas antes dela.
 */
export function planejarMeta(vendas: number, historico: FunilComercial[], taxasManuais: TaxasManuais = {}): EtapaMeta[] {
  const meses = historico.map(montarEtapas)
  const porVenda: Record<EtapaFunilId, number> = { leads: 0, conversas: 0, simulacoes: 0, visitas: 0, vendas: 1 }
  const origem: Record<EtapaFunilId, OrigemEtapa> = {
    leads: 'estimativa', conversas: 'estimativa', simulacoes: 'estimativa', visitas: 'estimativa', vendas: 'meta'
  }

  for (let i = ORDEM.length - 2; i >= 0; i--) {
    const id = ORDEM[i]
    const seguinte = ORDEM[i + 1] as PassagemId
    const real = porVendaNoHistorico(id, meses)
    porVenda[id] = real ?? porVenda[seguinte] / TAXAS_PADRAO[seguinte]
    if (real !== null) origem[id] = 'historico'
  }
  // Conversas sem histórico ficam mais perto da realidade partindo dos leads da própria loja
  if (origem.conversas === 'estimativa' && origem.leads === 'historico') {
    porVenda.conversas = porVenda.leads * TAXAS_PADRAO.conversas
  }

  const necessario = { ...porVenda, vendas }
  const taxas = {} as Record<PassagemId, number>
  for (let i = ORDEM.length - 2; i >= 0; i--) {
    const id = ORDEM[i]
    const seguinte = ORDEM[i + 1] as PassagemId
    taxas[seguinte] = taxasManuais[seguinte] ?? porVenda[seguinte] / porVenda[id]
    necessario[id] = necessario[seguinte] / taxas[seguinte]
  }

  const origemDaTaxa = (id: PassagemId, anterior: EtapaFunilId): OrigemTaxa => {
    if (taxasManuais[id] !== undefined) return 'gestor'
    return origem[id] === 'estimativa' || origem[anterior] === 'estimativa' ? 'padrao' : 'historico'
  }

  return ETAPAS_FUNIL.map(({ id, nome }, i) => ({
    id,
    nome,
    necessario: Math.round(necessario[id]),
    origem: origem[id],
    taxa: id === 'leads' ? null : taxas[id],
    origemTaxa: id === 'leads' ? null : origemDaTaxa(id, ORDEM[i - 1])
  }))
}

/** Parte do mês (YYYY-MM-01) que já passou, contando hoje: 0 no futuro e 1 em mês fechado. */
export function fracaoDoMes(mes: string, agora: Date = new Date()): number {
  const hoje = hojeLocal(agora)
  if (hoje.slice(0, 7) < mes.slice(0, 7)) return 0
  if (hoje.slice(0, 7) > mes.slice(0, 7)) return 1
  const [ano, numeroMes, dia] = hoje.split('-').map(Number)
  return dia / new Date(Date.UTC(ano, numeroMes, 0)).getUTCDate()
}

export interface Gargalo {
  nome: string
  realizado: number
  /** Quanto deveria ter até hoje para chegar à meta no fim do mês */
  esperado: number
}

/** Etapa mais atrasada em relação ao ritmo da meta; null se todas estão a pelo menos 90%. */
export function encontrarGargalo(plano: EtapaMeta[], realizado: EtapaFunil[], fracao: number): Gargalo | null {
  let pior: (Gargalo & { razao: number }) | null = null
  for (const etapa of plano) {
    const atual = realizado.find(e => e.id === etapa.id)
    const esperado = Math.round(etapa.necessario * fracao)
    if (etapa.id === 'vendas' || !atual || atual.situacao !== 'ok' || esperado === 0) continue
    const razao = atual.total / esperado
    if (razao < 0.9 && (!pior || razao < pior.razao)) {
      pior = { nome: etapa.nome, realizado: atual.total, esperado, razao }
    }
  }
  return pior && { nome: pior.nome, realizado: pior.realizado, esperado: pior.esperado }
}

/** Aceita só taxas válidas, para um valor inesperado no banco não quebrar a conta. */
export function limparTaxas(taxas: unknown): TaxasManuais {
  const limpas: TaxasManuais = {}
  if (!taxas || typeof taxas !== 'object') return limpas
  for (const id of ORDEM.slice(1) as PassagemId[]) {
    const valor = (taxas as Record<string, unknown>)[id]
    if (typeof valor === 'number' && valor >= 0.001 && valor <= 1) limpas[id] = valor
  }
  return limpas
}

function deslocarMes(mes: string, quantidade: number): string {
  const [ano, numeroMes] = mes.split('-').map(Number)
  return new Date(Date.UTC(ano, numeroMes - 1 + quantidade, 1)).toISOString().slice(0, 10)
}

/** Mês anterior, atual e os dois próximos, para o seletor da meta. */
export function mesesDaMeta(mesAtual: string): string[] {
  return [-1, 0, 1, 2].map(n => deslocarMes(mesAtual, n))
}

/** Últimos 3 meses fechados antes do mês da meta (e do mês atual, se a meta for futura). */
export function mesesDoHistorico(mesDaMeta: string, mesAtual: string): string[] {
  const base = mesDaMeta < mesAtual ? mesDaMeta : mesAtual
  return [-3, -2, -1].map(n => deslocarMes(base, n))
}
