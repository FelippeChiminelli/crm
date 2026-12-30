import { useQuery, useQueryClient } from '@tanstack/react-query'
import { obterDispositivo } from '../services/agenteService'
import { estadoDoAgente } from '../utils/agente'

const chave = (profileId: string) => ['fi-agente', profileId] as const

/** Computador do vendedor e se o agente está respondendo agora; reconsulta a cada 15 s. */
export function useAgente(profileId: string | undefined) {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: chave(profileId ?? ''),
    queryFn: () => obterDispositivo(profileId!),
    enabled: !!profileId,
    refetchInterval: 15_000
  })

  return {
    dispositivo: query.data ?? null,
    estado: estadoDoAgente(query.data),
    loading: query.isLoading,
    recarregar: () => queryClient.invalidateQueries({ queryKey: chave(profileId ?? '') }),
    consultar: async () => {
      const resultado = await query.refetch()
      return estadoDoAgente(resultado.data)
    }
  }
}
