import { Fragment, useState } from 'react'
import { Link } from 'react-router-dom'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { ChevronDownIcon, ChevronRightIcon, FunnelIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../contexts/AuthContext'
import { buscarFunilComercial } from '../../services/funilComercialService'
import { ds } from '../../utils/designSystem'
import {
  comparecimento,
  formatarTaxa,
  mesesDoFunil,
  montarEtapas,
  type EtapaFunil,
  type FunilComercial
} from '../../utils/funilComercial'

const seletor = 'rounded-md border border-gray-300 bg-white py-1.5 pl-2 pr-8 text-xs sm:text-sm text-gray-700 focus:border-primary-500 focus:ring-primary-500'

/** Funil do mês: volume de cada etapa e taxa de conversão entre elas. */
export function FunilComercialCard() {
  const { user } = useAuthContext()
  const meses = mesesDoFunil()
  const [mes, setMes] = useState(meses[0].valor)
  const [vendedor, setVendedor] = useState('')

  const { data: funil, isLoading, isError, isPlaceholderData, isFetching, refetch } = useQuery({
    queryKey: ['funil-comercial', user?.id, mes, vendedor || 'todos'],
    queryFn: () => buscarFunilComercial(mes, vendedor || null),
    enabled: Boolean(user?.id),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
    // Enquanto a carga inicial de conversas roda, a tela se atualiza sozinha
    refetchInterval: query => (query.state.data?.conversas_prontas === false ? 60 * 1000 : false)
  })

  return (
    <section className={ds.card()} aria-labelledby="funil-comercial-titulo">
      <div className="p-3 sm:p-4">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="funil-comercial-titulo" className="flex items-center gap-2 text-sm font-semibold text-gray-900 sm:text-base">
              <FunnelIcon className="h-5 w-5 text-primary-600" />
              Funil comercial
            </h2>
            <p className="text-xs text-gray-500">
              {funil && !funil.ve_loja ? 'Seus números no mês' : 'Volume de cada etapa no mês e conversão entre elas'}
            </p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-2">
            {funil?.ve_loja && (
              <select aria-label="Vendedor" className={`${seletor} max-w-[11rem] truncate`} value={vendedor} onChange={e => setVendedor(e.target.value)}>
                <option value="">Toda a loja</option>
                {funil.vendedores.map(v => (
                  <option key={v.id} value={v.id}>{v.nome || 'Sem nome'}</option>
                ))}
              </select>
            )}
            <select aria-label="Mês" className={seletor} value={mes} onChange={e => setMes(e.target.value)}>
              {meses.map(m => <option key={m.valor} value={m.valor}>{m.nome}</option>)}
            </select>
          </div>
        </div>

        {isError ? (
          <div className="flex flex-col items-center gap-3 py-6 text-center" role="alert">
            <p className="text-sm text-gray-600">Não foi possível carregar o funil.</p>
            <button type="button" className={ds.button('secondary')} disabled={isFetching} onClick={() => refetch()}>
              Tentar novamente
            </button>
          </div>
        ) : isLoading || !funil ? (
          <div className="h-[420px] animate-pulse rounded-lg bg-gray-100 md:h-28" role="status" aria-label="Carregando funil" />
        ) : (
          <div className={isPlaceholderData ? 'opacity-50 transition-opacity' : 'transition-opacity'} aria-busy={isPlaceholderData}>
            <Etapas funil={funil} />
          </div>
        )}
      </div>
    </section>
  )
}

function Etapas({ funil }: { funil: FunilComercial }) {
  const etapas = montarEtapas(funil)
  return (
    <>
      <div className="flex flex-col md:flex-row md:items-stretch">
        {etapas.map((etapa, i) => (
          <Fragment key={etapa.id}>
            {i > 0 && <Passagem de={etapas[i - 1]} para={etapa} />}
            <Etapa etapa={etapa} volumes={funil.volumes} />
          </Fragment>
        ))}
      </div>
      {etapas.some(e => e.taxa !== null && e.taxa > 1) && (
        <p className="mt-3 text-xs text-gray-500">
          Taxas acima de 100% acontecem quando a etapa recebe leads de meses anteriores ou que pularam a etapa de antes.
        </p>
      )}
    </>
  )
}

function Passagem({ de, para }: { de: EtapaFunil; para: EtapaFunil }) {
  return (
    <div
      className="flex items-center justify-center gap-1 py-1 text-primary-700 md:w-12 md:flex-col md:gap-0 md:py-0 lg:w-16"
      title={`Conversão de ${de.nome.toLowerCase()} para ${para.nome.toLowerCase()}`}
    >
      <span className="text-sm font-semibold">{formatarTaxa(para.taxa)}</span>
      <ChevronDownIcon className="h-4 w-4 text-gray-400 md:hidden" />
      <ChevronRightIcon className="hidden h-4 w-4 text-gray-400 md:block" />
    </div>
  )
}

function Etapa({ etapa, volumes }: { etapa: EtapaFunil; volumes: FunilComercial['volumes'] }) {
  const { isAdmin } = useAuthContext()
  const presenca = comparecimento(volumes)
  return (
    <div className="min-w-0 flex-1 rounded-lg border border-gray-100 bg-gray-50 px-2 py-2.5 text-center md:py-4">
      <p className="text-xs font-medium text-gray-600">{etapa.nome}</p>
      {etapa.situacao === 'ok' ? (
        <p className="mt-0.5 text-xl font-bold text-gray-900 sm:text-2xl">{etapa.total.toLocaleString('pt-BR')}</p>
      ) : (
        <p className="mt-1 text-sm text-gray-500">
          {etapa.situacao === 'calculando' ? 'Calculando histórico' : 'Não configurada'}
        </p>
      )}
      {etapa.situacao === 'nao_configurada' && isAdmin && (
        <Link to="/admin?tab=funilMarcacoes" className="text-xs font-medium text-primary-600 hover:underline">
          Configurar etapas
        </Link>
      )}
      {etapa.id === 'visitas' && volumes.visitas_agendadas > 0 && (
        <p className="mt-0.5 text-xs text-gray-500">
          {presenca !== null && 'de '}
          {volumes.visitas_agendadas.toLocaleString('pt-BR')} {volumes.visitas_agendadas === 1 ? 'agendada' : 'agendadas'}
          {presenca !== null && ` (${formatarTaxa(presenca)})`}
        </p>
      )}
    </div>
  )
}
