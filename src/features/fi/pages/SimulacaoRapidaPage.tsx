import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuthContext } from '../../../contexts/AuthContext'
import { FiLayout } from '../FiLayout'
import { useFiBancos } from '../hooks/useFiBancos'
import { useSimulacoes } from '../hooks/useSimulacoes'
import { obterLead } from '../services/fiService'
import type { Negociacao } from '../types'
import { FormularioSimulacao } from '../components/FormularioSimulacao'
import { SimulandoBancosModal } from '../components/SimulandoBancosModal'
import { Cabecalho, FaixaDestaque } from '../components/layout/Pagina'

/**
 * Aceita ?lead=<id> para abrir já com o lead escolhido (vindo da tela do lead).
 * Vinda dos resultados, a navegação traz em `state.negociacao` os dados da simulação anterior.
 */
export default function SimulacaoRapidaPage() {
  const [params] = useSearchParams()
  const leadParam = params.get('lead')
  const negociacaoAnterior = (useLocation().state as { negociacao?: Negociacao } | null)?.negociacao ?? null
  const { user } = useAuthContext()
  const { bancos, credencialDo, nomeBanco, loading } = useFiBancos(user?.id)
  const leadQuery = useQuery({ queryKey: ['fi-lead', leadParam], queryFn: () => obterLead(leadParam!), enabled: !!leadParam })
  const [enviada, setEnviada] = useState<{ leadId: string; loteId: string } | null>(null)
  const { loteDe } = useSimulacoes(enviada?.leadId, !!enviada)
  const lote = enviada ? loteDe(enviada.loteId) : undefined

  const carregando = loading || (!!leadParam && leadQuery.isLoading)

  return (
    <FiLayout largo>
      <Cabecalho
        secao="Simulação"
        titulo="Simulação"
        destaque="Rápida"
        descricao="Preencha os dados abaixo para simular o financiamento em vários bancos de uma vez."
      />
      <FaixaDestaque>
        Mais <strong>agilidade</strong> na análise de crédito dos seus clientes.
      </FaixaDestaque>

      {carregando ? (
        <p className="text-sm text-gray-500">Carregando...</p>
      ) : bancos.length === 0 ? (
        <p className="text-sm text-gray-500">Nenhum banco disponível para simulação no momento.</p>
      ) : (
        <FormularioSimulacao
          key={leadQuery.data?.id ?? 'novo'}
          leadInicial={leadQuery.data ?? null}
          negociacaoInicial={negociacaoAnterior}
          bancos={bancos}
          credencialDo={credencialDo}
          onSolicitada={(leadId, loteId) => setEnviada({ leadId, loteId })}
        />
      )}

      {lote && <SimulandoBancosModal lote={lote} nomeBanco={nomeBanco} onClose={() => setEnviada(null)} />}
    </FiLayout>
  )
}
