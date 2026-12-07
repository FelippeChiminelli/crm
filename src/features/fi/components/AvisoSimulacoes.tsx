import { useAuthContext } from '../../../contexts/AuthContext'
import { useAvisoConclusao } from '../hooks/useAvisoConclusao'

/** Fica montado no layout do CRM para avisar a conclusão das simulações em qualquer tela. */
export function AvisoSimulacoes() {
  const { user } = useAuthContext()
  useAvisoConclusao(user?.id)
  return null
}
