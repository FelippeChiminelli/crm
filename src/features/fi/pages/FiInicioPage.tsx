import { useState } from 'react'
import { ClockIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../../contexts/AuthContext'
import { FiLayout } from '../FiLayout'
import { useFiBancos } from '../hooks/useFiBancos'
import { useSimulacoes } from '../hooks/useSimulacoes'
import { LinhaLote } from '../components/LinhaLote'
import { NumerosDoDia } from '../components/NumerosDoDia'
import { SimulandoBancosModal } from '../components/SimulandoBancosModal'
import { Bloco, Cabecalho, FaixaDestaque } from '../components/layout/Pagina'

export default function FiInicioPage() {
  const { user } = useAuthContext()
  const { nomeBanco } = useFiBancos(user?.id)
  const { lotes, loteDe, loading } = useSimulacoes()
  const [loteAberto, setLoteAberto] = useState<string | null>(null)
  const lote = loteAberto ? loteDe(loteAberto) : undefined

  return (
    <FiLayout>
      <Cabecalho
        secao="Bem-vindo!"
        titulo="Simulador de"
        destaque="Crédito"
        descricao="Aqui você simula e encontra as melhores condições de financiamento para seus clientes."
      />
      <FaixaDestaque>
        Mais <strong>oportunidades</strong> para seus clientes.
      </FaixaDestaque>

      {!loading && <NumerosDoDia lotes={lotes} />}

      <Bloco icone={ClockIcon} titulo="Últimas simulações" descricao="Atualizadas ao vivo conforme os bancos respondem.">
        {loading ? (
          <p className="text-sm text-gray-500">Carregando...</p>
        ) : lotes.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhuma simulação feita ainda.</p>
        ) : (
          <ul className="space-y-2">
            {lotes.slice(0, 8).map((l) => (
              <LinhaLote key={l.id} lote={l} nomeBanco={nomeBanco} onAbrir={() => setLoteAberto(l.id)} mostrarLead />
            ))}
          </ul>
        )}
      </Bloco>

      {lote && <SimulandoBancosModal lote={lote} nomeBanco={nomeBanco} onClose={() => setLoteAberto(null)} />}
    </FiLayout>
  )
}
