import { useMemo, useState } from 'react'
import { ClockIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../../contexts/AuthContext'
import { FiLayout } from '../FiLayout'
import { useFiBancos } from '../hooks/useFiBancos'
import { useSimulacoes } from '../hooks/useSimulacoes'
import { FiltroUltimasSimulacoes } from '../components/FiltroUltimasSimulacoes'
import { LinhaLote } from '../components/LinhaLote'
import { NumerosDoDia } from '../components/NumerosDoDia'
import { SimulandoBancosModal } from '../components/SimulandoBancosModal'
import { Bloco, Cabecalho, FaixaDestaque } from '../components/layout/Pagina'
import { filtroAtivo, LIMITE_ULTIMAS, loteCombina, type FiltroSimulacao } from '../utils/filtroSimulacao'

const FILTRO_VAZIO: FiltroSimulacao = { nome: '', placa: '', telefone: '' }

export default function FiInicioPage() {
  const { user } = useAuthContext()
  const { nomeBanco } = useFiBancos(user?.id)
  const { lotes, loteDe, loading } = useSimulacoes()
  const [loteAberto, setLoteAberto] = useState<string | null>(null)
  const [filtro, setFiltro] = useState<FiltroSimulacao>(FILTRO_VAZIO)
  const lote = loteAberto ? loteDe(loteAberto) : undefined
  const encontrados = useMemo(() => lotes.filter((item) => loteCombina(item, filtro)), [lotes, filtro])
  const visiveis = encontrados.slice(0, LIMITE_ULTIMAS)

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
        <FiltroUltimasSimulacoes filtro={filtro} onChange={setFiltro} />
        {loading ? (
          <p className="text-sm text-gray-500">Carregando...</p>
        ) : lotes.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhuma simulação feita ainda.</p>
        ) : visiveis.length === 0 ? (
          <p className="text-sm text-gray-500">Nenhuma simulação encontrada com esses filtros.</p>
        ) : (
          <>
            <ul className="space-y-2">
              {visiveis.map((l) => (
                <LinhaLote key={l.id} lote={l} nomeBanco={nomeBanco} onAbrir={() => setLoteAberto(l.id)} mostrarLead />
              ))}
            </ul>
            {encontrados.length > LIMITE_ULTIMAS && (
              <p className="mt-3 text-xs text-gray-500">
                Mostrando {LIMITE_ULTIMAS} de {encontrados.length}
                {filtroAtivo(filtro) ? ' simulações encontradas.' : ' simulações.'}
              </p>
            )}
          </>
        )}
      </Bloco>

      {lote && <SimulandoBancosModal lote={lote} nomeBanco={nomeBanco} onClose={() => setLoteAberto(null)} />}
    </FiLayout>
  )
}
