import { useEffect } from 'react'
import { useToastContext } from '../../../contexts/ToastContext'
import { escutarSimulacoes, statusDoLote } from '../services/fiService'
import type { FiSimulacao } from '../types'
import { loteEstaAberto } from '../utils/lotesAbertos'
import { EM_ANDAMENTO } from '../utils/situacao'

const DURACAO_MS = 10_000

/** Avisa o vendedor quando todos os bancos de uma simulação dele responderam e o modal do lote está fechado. */
export function useAvisoConclusao(profileId: string | undefined) {
  const { showSuccess } = useToastContext()

  useEffect(() => {
    if (!profileId) return
    const avisados = new Set<string>()

    const verificar = async (simulacao: FiSimulacao & { profile_id?: string }) => {
      const loteId = simulacao.lote_id
      if (!loteId || simulacao.profile_id !== profileId) return
      if (EM_ANDAMENTO.has(simulacao.status)) return void avisados.delete(loteId)
      if (avisados.has(loteId) || loteEstaAberto(loteId)) return

      const lote = await statusDoLote(loteId)
      if (lote.simulacoes.some((s) => EM_ANDAMENTO.has(s.status)) || avisados.has(loteId)) return
      avisados.add(loteId)
      const aprovados = lote.simulacoes.filter((s) => s.resultado?.status === 'aprovado').length
      showSuccess(
        `Simulação de ${lote.lead ?? 'cliente'} concluída`,
        `${aprovados} de ${lote.simulacoes.length} ${lote.simulacoes.length === 1 ? 'banco aprovou' : 'bancos aprovaram'}. Veja em F&I › Clientes.`,
        DURACAO_MS
      )
    }

    return escutarSimulacoes(undefined, (s) => void verificar(s).catch(() => undefined))
  }, [profileId, showSuccess])
}
