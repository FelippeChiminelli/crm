import { useCallback, useState } from 'react'
import { getLeadById } from '../../../services/leadService'
import { useToastContext } from '../../../contexts/ToastContext'
import type { Lead } from '../../../types'

export function useDetalheLead() {
  const { showError } = useToastContext()
  const [lead, setLead] = useState<Lead | null>(null)

  const abrir = useCallback(async (leadId: string) => {
    const { data, error } = await getLeadById(leadId)
    if (error || !data) {
      showError('Não foi possível abrir o lead.')
      return
    }
    setLead(data)
  }, [showError])

  const fechar = useCallback(() => setLead(null), [])

  return { lead, abrir, fechar, atualizar: setLead }
}
