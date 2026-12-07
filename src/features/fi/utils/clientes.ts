import type { LoteSimulacao } from '../hooks/useSimulacoes'
import { emAndamento, resultadoDe, type Selo } from './situacao'

export interface ClienteFi {
  leadId: string
  nome: string
  cpf: string
  placa: string
  ultimoLote: LoteSimulacao
  totalLotes: number
}

/** Um cliente por lead, a partir dos lotes (já em ordem do mais recente). */
export function clientesDosLotes(lotes: LoteSimulacao[]): ClienteFi[] {
  const porLead = new Map<string, ClienteFi>()
  for (const lote of lotes) {
    const primeira = lote.simulacoes[0]
    if (!primeira) continue
    const atual = porLead.get(primeira.lead_id)
    if (atual) {
      atual.totalLotes += 1
      continue
    }
    porLead.set(primeira.lead_id, {
      leadId: primeira.lead_id,
      nome: primeira.leads?.name ?? 'Lead',
      cpf: primeira.entrada.negociacao.cpf,
      placa: primeira.entrada.negociacao.placa,
      ultimoLote: lote,
      totalLotes: 1
    })
  }
  return [...porLead.values()]
}

export type SituacaoCliente = 'aprovado' | 'simulando' | 'reprovado' | 'versao' | 'sem_resposta'

export const SELO_CLIENTE: Record<SituacaoCliente, Selo> = {
  aprovado: { rotulo: 'Aprovado', classe: 'bg-green-100 text-green-700' },
  simulando: { rotulo: 'Simulando...', classe: 'bg-blue-100 text-blue-700' },
  reprovado: { rotulo: 'Reprovado', classe: 'bg-red-100 text-red-700' },
  versao: { rotulo: 'Escolha a versão', classe: 'bg-amber-100 text-amber-800' },
  sem_resposta: { rotulo: 'Sem resposta', classe: 'bg-gray-100 text-gray-600' }
}

/** Situação do cliente pela simulação mais recente: basta um banco aprovar. */
export function situacaoDoLote(lote: LoteSimulacao): SituacaoCliente {
  const s = lote.simulacoes
  if (s.some((x) => resultadoDe(x)?.status === 'aprovado')) return 'aprovado'
  if (s.some(emAndamento)) return 'simulando'
  if (s.some((x) => resultadoDe(x)?.status === 'reprovado')) return 'reprovado'
  if (s.some((x) => x.status === 'aguardando_versao')) return 'versao'
  return 'sem_resposta'
}

export function seloDoLote(lote: LoteSimulacao): Selo {
  return SELO_CLIENTE[situacaoDoLote(lote)]
}
