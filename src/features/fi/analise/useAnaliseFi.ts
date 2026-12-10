import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { buscarAnalise } from './analiseService'
import type { PeriodoAnalise } from './tipos'

/** Análise do período; troca de filtro mantém os números anteriores na tela até chegar a resposta. */
export function useAnaliseFi(periodo: PeriodoAnalise, vendedor: string | null) {
  const query = useQuery({
    queryKey: ['fi-analise', periodo.inicio, periodo.fim, vendedor ?? 'todos'],
    queryFn: () => buscarAnalise(periodo, vendedor),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000
  })
  return { analise: query.data, carregando: query.isLoading, atualizando: query.isFetching, erro: query.error }
}
