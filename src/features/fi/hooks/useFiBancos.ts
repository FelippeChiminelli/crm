import { useQuery, useQueryClient } from '@tanstack/react-query'
import { listarBancos, listarCredenciais } from '../services/fiService'

export const fiKeys = {
  bancos: ['fi-bancos'] as const,
  credenciais: (profileId: string) => ['fi-credenciais', profileId] as const,
  simulacoes: (leadId?: string) => ['fi-simulacoes', leadId ?? 'todas'] as const
}

/** Bancos ativos no Aucta e as credenciais que o vendedor já cadastrou para eles. */
export function useFiBancos(profileId: string | undefined) {
  const queryClient = useQueryClient()

  const bancosQuery = useQuery({
    queryKey: fiKeys.bancos,
    queryFn: listarBancos,
    staleTime: 10 * 60 * 1000
  })

  const credenciaisQuery = useQuery({
    queryKey: fiKeys.credenciais(profileId ?? ''),
    queryFn: () => listarCredenciais(profileId!),
    enabled: !!profileId
  })

  const credenciais = credenciaisQuery.data ?? []
  const bancos = bancosQuery.data ?? []

  return {
    bancos,
    nomeBanco: (codigo: string) => bancos.find((b) => b.codigo === codigo)?.nome ?? codigo,
    credencialDo: (banco: string) => credenciais.find((c) => c.banco === banco),
    loading: bancosQuery.isLoading || credenciaisQuery.isLoading,
    recarregarCredenciais: () =>
      queryClient.invalidateQueries({ queryKey: fiKeys.credenciais(profileId ?? '') })
  }
}
