import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { BanknotesIcon, PlusIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../../contexts/AuthContext'
import { useIsLojaVeiculo } from '../../../hooks/useIsLojaVeiculo'
import { SectionCard } from '../../../components/leads/detail-modal/SectionCard'
import { useFiBancos } from '../hooks/useFiBancos'
import { useSimulacoes } from '../hooks/useSimulacoes'
import { estadoNovaSimulacao } from '../utils/novaSimulacao'
import { LinhaLote } from './LinhaLote'
import { SimulandoBancosModal } from './SimulandoBancosModal'

interface LeadSimulacoesSectionProps {
  leadId: string
  readOnly?: boolean
}

/** Simulações de financiamento (F&I) do lead. */
export function LeadSimulacoesSection({ leadId, readOnly }: LeadSimulacoesSectionProps) {
  const isLojaVeiculo = useIsLojaVeiculo()
  const { user } = useAuthContext()
  const { bancos, nomeBanco } = useFiBancos(isLojaVeiculo ? user?.id : undefined)
  const navigate = useNavigate()
  const { lotes, loteDe, loading } = useSimulacoes(leadId, isLojaVeiculo)
  const [loteAberto, setLoteAberto] = useState<string | null>(null)

  if (!isLojaVeiculo) return null

  const lote = loteAberto ? loteDe(loteAberto) : undefined

  const acoes = !readOnly && bancos.length > 0 && (
    <button
      onClick={() => navigate(`/fi/simulacao?lead=${leadId}`, { state: estadoNovaSimulacao(lotes[0]) })}
      className="flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-lg bg-primary-500 text-white hover:bg-primary-600"
    >
      <PlusIcon className="w-3.5 h-3.5" />
      Simular
    </button>
  )

  return (
    <SectionCard title="Simulações de financiamento" theme="green" icon={BanknotesIcon} headerRight={acoes || undefined}>
      {loading ? (
        <p className="text-sm text-gray-500">Carregando...</p>
      ) : lotes.length === 0 ? (
        <p className="text-sm text-gray-500">Nenhuma simulação feita para este lead.</p>
      ) : (
        <ul className="space-y-2">
          {lotes.slice(0, 10).map((l) => (
            <LinhaLote key={l.id} lote={l} nomeBanco={nomeBanco} onAbrir={() => setLoteAberto(l.id)} />
          ))}
        </ul>
      )}

      {lote && <SimulandoBancosModal lote={lote} nomeBanco={nomeBanco} onClose={() => setLoteAberto(null)} />}
    </SectionCard>
  )
}
