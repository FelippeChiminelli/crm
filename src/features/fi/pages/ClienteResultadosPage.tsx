import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeftIcon, ChartBarIcon, DocumentArrowDownIcon, PlusIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../../contexts/AuthContext'
import { FiLayout } from '../FiLayout'
import { useFiBancos } from '../hooks/useFiBancos'
import { useSimulacoes } from '../hooks/useSimulacoes'
import { ordenarResultados } from '../utils/comparativo'
import { estadoNovaSimulacao } from '../utils/novaSimulacao'
import { formatarNascimento, mascararCpf } from '../utils/formatacao'
import { nomeQuemSimulou } from '../utils/quemSimulou'
import { resultadoDe } from '../utils/situacao'
import { CardBanco } from '../components/CardBanco'
import { ExportarPdfModal } from '../components/ExportarPdfModal'
import { QuadroComparativo } from '../components/QuadroComparativo'
import { ResumoVeiculo } from '../components/ResumoVeiculo'
import { Bloco, Cabecalho, classeCampo, FaixaDestaque } from '../components/layout/Pagina'

const dataHora = (iso: string) => new Date(iso).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })

export default function ClienteResultadosPage() {
  const { leadId } = useParams<{ leadId: string }>()
  const navigate = useNavigate()
  const { user } = useAuthContext()
  const { nomeBanco } = useFiBancos(user?.id)
  const { lotes, loading } = useSimulacoes(leadId, !!leadId)
  const [loteEscolhido, setLoteEscolhido] = useState<string | null>(null)
  const [exportando, setExportando] = useState(false)

  const lote = lotes.find((l) => l.id === loteEscolhido) ?? lotes[0]
  const primeira = lote?.simulacoes[0]
  const negociacao = primeira?.entrada.negociacao

  return (
    <FiLayout>
      <button onClick={() => navigate('/fi/clientes')} className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-sm font-medium text-primary-600 hover:bg-gray-50">
        <ArrowLeftIcon className="h-4 w-4" />
        Voltar
      </button>
      <Cabecalho
        secao="Simulação"
        titulo="Resultados da"
        destaque="Simulação"
        descricao="Veja o retorno de cada banco para este cliente."
        acoes={
          leadId && (
            <div className="flex items-center gap-2">
              {lote?.simulacoes.some((s) => resultadoDe(s)) && (
                <button onClick={() => setExportando(true)} className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-primary-600 hover:bg-gray-50">
                  <DocumentArrowDownIcon className="h-4 w-4" />
                  Exportar PDF
                </button>
              )}
              <Link to={`/fi/simulacao?lead=${leadId}`} state={estadoNovaSimulacao(lote)} className="flex items-center gap-1.5 rounded-lg bg-primary-500 px-3 py-2 text-sm font-medium text-white hover:bg-primary-600">
                <PlusIcon className="h-4 w-4" />
                Nova simulação
              </Link>
            </div>
          )
        }
      />
      <FaixaDestaque>
        Cada banco, o <strong>resultado</strong> da sua simulação.
      </FaixaDestaque>

      {loading ? (
        <p className="text-sm text-gray-500">Carregando...</p>
      ) : !lote || !primeira ? (
        <p className="text-sm text-gray-500">Nenhuma simulação encontrada para este cliente.</p>
      ) : (
        <>
          <div className="rounded-2xl border border-gray-200 border-l-4 border-l-primary-500 bg-white px-5 py-4">
            <Link to={`/leads/${primeira.lead_id}`} className="text-lg font-semibold text-gray-900 hover:text-primary-600">
              {primeira.leads?.name ?? 'Lead'}
            </Link>
            <p className="text-sm text-gray-500">responsável: {nomeQuemSimulou(primeira)}</p>
            <p className="text-sm text-gray-500">CPF: {mascararCpf(negociacao?.cpf ?? '')}</p>
            <p className="text-sm text-gray-500">Nascimento: {formatarNascimento(negociacao?.data_nascimento)}</p>
            <p className="text-sm text-gray-500">Observações: {negociacao?.observacoes || 'Sem observações'}</p>
            <div className="mt-3 border-t border-gray-100 pt-3">
              <ResumoVeiculo simulacoes={lote.simulacoes} />
            </div>
          </div>

          <QuadroComparativo simulacoes={lote.simulacoes} nomeBanco={nomeBanco} />

          <Bloco
            icone={ChartBarIcon}
            titulo="Resultados por Banco"
            descricao="Retorno das simulações realizadas para o cliente."
            acoes={
              lotes.length > 1 && (
                <select className={`${classeCampo} w-auto`} value={lote.id} onChange={(e) => setLoteEscolhido(e.target.value)} aria-label="Simulação">
                  {lotes.map((l) => (
                    <option key={l.id} value={l.id}>
                      {dataHora(l.criadoEm)} · {l.simulacoes[0]?.entrada.negociacao.placa}
                    </option>
                  ))}
                </select>
              )
            }
          >
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {ordenarResultados(lote.simulacoes).map((s) => (
                <CardBanco key={s.id} simulacao={s} nomeBanco={nomeBanco(s.banco)} />
              ))}
            </div>
          </Bloco>
          {exportando && (
            <ExportarPdfModal
              simulacoes={lote.simulacoes}
              nomeBanco={nomeBanco}
              cliente={primeira.leads?.name ?? 'Cliente'}
              onClose={() => setExportando(false)}
            />
          )}
        </>
      )}
    </FiLayout>
  )
}
