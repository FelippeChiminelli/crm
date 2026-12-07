import { useLocation } from 'react-router-dom'
import { useAuthContext } from '../../../../contexts/AuthContext'
import { useAgente } from '../../hooks/useAgente'
import { StatusAgente } from './StatusAgente'

/** Aviso no topo das telas do F&I enquanto o computador da loja não estiver conectado. */
export function AlertaAgente() {
  const { user } = useAuthContext()
  const { pathname } = useLocation()
  const { estado, dispositivo, loading } = useAgente(user?.id)

  if (loading || estado === 'conectado' || pathname.startsWith('/fi/conexao')) return null
  return <StatusAgente estado={estado} dispositivo={dispositivo} compacto />
}
