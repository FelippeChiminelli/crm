import { useEffect, useMemo } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { escutarSimulacoes, listarSimulacoes } from '../services/fiService'
import type { FiSimulacao } from '../types'
import { mesclarSimulacaoAoVivo } from '../utils/quemSimulou'
import { fiKeys } from './useFiBancos'

export interface LoteSimulacao {
  id: string
  criadoEm: string
  simulacoes: FiSimulacao[]
}

const instante = (iso: string) => new Date(iso).getTime()

/**
 * Simulações agrupadas por lote, atualizadas ao vivo conforme os robôs respondem.
 * Com leadId, só as do lead; sem, todas as que o usuário pode ver.
 */
export function useSimulacoes(leadId?: string, enabled = true) {
  const queryClient = useQueryClient()
  const chave = fiKeys.simulacoes(leadId)

  const query = useQuery({
    queryKey: chave,
    queryFn: () => listarSimulacoes(leadId),
    enabled
  })

  useEffect(() => {
    if (!enabled) return
    const recarregarLista = () => queryClient.invalidateQueries({ queryKey: fiKeys.simulacoes(leadId) })
    return escutarSimulacoes(
      leadId,
      (simulacao) => {
        let nova = false
        queryClient.setQueryData<FiSimulacao[]>(fiKeys.simulacoes(leadId), (atuais = []) => {
          const anterior = atuais.find((s) => s.id === simulacao.id)
          nova = !anterior
          const mesclada = mesclarSimulacaoAoVivo(anterior, simulacao)
          return [mesclada, ...atuais.filter((s) => s.id !== simulacao.id)].sort(
            (a, b) => instante(b.created_at) - instante(a.created_at)
          )
        })
        // Simulação nova chega sem o nome do lead nem de quem simulou; busca de novo para completar.
        if (nova) recarregarLista()
      },
      // O lote recém-criado e o cache de 30 s da lista ficam de fora dos eventos; a lista vem de novo.
      recarregarLista
    )
  }, [enabled, leadId, queryClient])

  const lotes = useMemo(() => agruparPorLote(query.data ?? []), [query.data])

  return {
    lotes,
    loteDe: (loteId: string) => lotes.find((l) => l.id === loteId),
    loading: query.isLoading,
    recarregar: () => queryClient.invalidateQueries({ queryKey: chave })
  }
}

function agruparPorLote(simulacoes: FiSimulacao[]): LoteSimulacao[] {
  const porLote = new Map<string, LoteSimulacao>()
  for (const s of simulacoes) {
    // Simulações anteriores aos lotes viram um lote de um banco só.
    const loteId = s.lote_id ?? s.id
    const lote = porLote.get(loteId) ?? { id: loteId, criadoEm: s.created_at, simulacoes: [] }
    lote.simulacoes.push(s)
    if (instante(s.created_at) < instante(lote.criadoEm)) lote.criadoEm = s.created_at
    porLote.set(loteId, lote)
  }
  return [...porLote.values()].sort((a, b) => instante(b.criadoEm) - instante(a.criadoEm))
}
