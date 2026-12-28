import { keepPreviousData, useQueries, useQuery } from '@tanstack/react-query'
import { useAuthContext } from '../contexts/AuthContext'
import { buscarFunilComercial } from '../services/funilComercialService'

const MINUTO = 60 * 1000

function consultaFunil(userId: string | undefined, mes: string, vendedor: string) {
  return {
    queryKey: ['funil-comercial', userId, mes, vendedor || 'todos'],
    queryFn: () => buscarFunilComercial(mes, vendedor || null),
    refetchOnWindowFocus: false
  }
}

/** Funil de um mês; `vendedor` vazio é a loja toda. */
export function useFunilComercial(mes: string, vendedor: string, ativo = true) {
  const { user } = useAuthContext()
  return useQuery({
    ...consultaFunil(user?.id, mes, vendedor),
    enabled: ativo && Boolean(user?.id),
    placeholderData: keepPreviousData,
    staleTime: 5 * MINUTO,
    // Enquanto a carga inicial de conversas roda, a tela se atualiza sozinha
    refetchInterval: query => (query.state.data?.conversas_prontas === false ? MINUTO : false)
  })
}

/** Meses fechados, que quase não mudam: ficam em cache por horas para não reler o banco. */
export function useHistoricoFunil(meses: string[], vendedor: string, ativo: boolean) {
  const { user } = useAuthContext()
  const consultas = useQueries({
    queries: meses.map(mes => ({
      ...consultaFunil(user?.id, mes, vendedor),
      enabled: ativo && Boolean(user?.id),
      staleTime: 6 * 60 * MINUTO,
      gcTime: 6 * 60 * MINUTO
    }))
  })
  const dados = consultas.flatMap(c => (c.data ? [c.data] : []))
  return {
    historico: dados.length === meses.length ? dados : null,
    erro: consultas.some(c => c.isError),
    recarregar: () => consultas.forEach(c => { if (c.isError) c.refetch() })
  }
}
