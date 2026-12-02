import { useAuthContext } from '../contexts/AuthContext'

/** A empresa do usuário tem o módulo F&I ligado (empresas.modulo_fi = true)? */
export function useModuloFi(): boolean {
  const { moduloFi } = useAuthContext()
  return moduloFi
}
