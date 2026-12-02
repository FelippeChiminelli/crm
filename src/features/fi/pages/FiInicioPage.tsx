import { useState } from 'react'
import { Link } from 'react-router-dom'
import { BoltIcon, ClockIcon, KeyIcon, UserGroupIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../../contexts/AuthContext'
import { FiLayout } from '../FiLayout'
import { useFiBancos } from '../hooks/useFiBancos'
import { useSimulacoes } from '../hooks/useSimulacoes'
import { useAgente } from '../hooks/useAgente'
import { StatusAgente } from '../components/agente/StatusAgente'
import { LinhaLote } from '../components/LinhaLote'
import { SimulandoBancosModal } from '../components/SimulandoBancosModal'
import { Bloco, Cabecalho, FaixaDestaque } from '../components/layout/Pagina'

const ATALHOS = [
  { para: '/fi/simulacao', titulo: 'Simulação Rápida', descricao: 'Simule o financiamento em vários bancos de uma vez.', icone: BoltIcon },
  { para: '/fi/clientes', titulo: 'Clientes', descricao: 'Histórico de clientes e resultados por banco.', icone: UserGroupIcon },
  { para: '/fi/credenciais', titulo: 'Credenciais dos bancos', descricao: 'Configure seu acesso a cada banco.', icone: KeyIcon }
]

export default function FiInicioPage() {
  const { user } = useAuthContext()
  const { nomeBanco } = useFiBancos(user?.id)
  const { lotes, loteDe, loading } = useSimulacoes()
  const agente = useAgente(user?.id)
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

      {!agente.loading && <StatusAgente estado={agente.estado} dispositivo={agente.dispositivo} compacto />}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {ATALHOS.map(({ para, titulo, descricao, icone: Icone }) => (
          <Link key={para} to={para} className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-white p-4 hover:border-primary-300 hover:shadow-sm">
            <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-primary-50">
              <Icone className="h-5 w-5 text-primary-500" />
            </span>
            <div>
              <p className="font-semibold text-gray-900">{titulo}</p>
              <p className="text-xs text-gray-500">{descricao}</p>
            </div>
          </Link>
        ))}
      </div>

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
