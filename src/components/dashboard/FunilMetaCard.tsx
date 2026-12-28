import { Fragment, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ChevronDownIcon, ChevronRightIcon, FlagIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../contexts/AuthContext'
import { useToastContext } from '../../contexts/ToastContext'
import { useFunilComercial, useHistoricoFunil } from '../../hooks/useFunilComercial'
import { buscarMeta, removerMeta, salvarMeta, type MetaFunil } from '../../services/funilMetaService'
import { ds } from '../../utils/designSystem'
import { formatarTaxa, mesesDoFunil, montarEtapas, nomeDoMes, type EtapaFunil, type FunilComercial } from '../../utils/funilComercial'
import {
  encontrarGargalo,
  fracaoDoMes,
  mesesDaMeta,
  mesesDoHistorico,
  planejarMeta,
  type EtapaMeta,
  type OrigemTaxa,
  type PassagemId,
  type TaxasManuais
} from '../../utils/funilMeta'

const seletor = 'rounded-md border border-gray-300 bg-white py-1.5 pl-2 pr-8 text-xs sm:text-sm text-gray-700 focus:border-primary-500 focus:ring-primary-500'
const ORIGEM_TAXA: Record<OrigemTaxa, { rotulo: string; explicacao: string; cor: string }> = {
  padrao: { rotulo: 'padrão', explicacao: 'Taxa padrão: a loja ainda não tem registro suficiente nesta passagem', cor: 'text-gray-500' },
  historico: { rotulo: 'histórico', explicacao: 'Calculada pelos últimos 3 meses fechados da loja', cor: 'text-green-700' },
  gestor: { rotulo: 'ajustada', explicacao: 'Taxa definida pelo gestor para este mês', cor: 'text-blue-700' }
}
const numero = (n: number) => n.toLocaleString('pt-BR')

/** Funil da meta: quanto fazer em cada etapa para vender o que a loja quer no mês. */
export function FunilMetaCard() {
  const { user, isAdmin } = useAuthContext()
  const mesAtual = mesesDoFunil()[0].valor
  const [mes, setMes] = useState(mesAtual)
  const [vendedor, setVendedor] = useState('')

  const { data: funilAtual, isError: erroFunil, refetch: recarregarFunil } = useFunilComercial(mesAtual, '')
  const veLoja = funilAtual?.ve_loja ?? false
  // Quem não vê a loja só tem a própria meta
  const alvo = veLoja ? vendedor || null : user?.id ?? null

  const { data: meta, isLoading, isError, refetch } = useQuery({
    queryKey: ['funil-meta', user?.id, mes, alvo ?? 'loja'],
    queryFn: () => buscarMeta(mes, alvo),
    enabled: Boolean(user?.id && funilAtual),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  })

  return (
    <section className={ds.card()} aria-labelledby="funil-meta-titulo">
      <div className="p-3 sm:p-4">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="funil-meta-titulo" className="flex items-center gap-2 text-sm font-semibold text-gray-900 sm:text-base">
              <FlagIcon className="h-5 w-5 text-primary-600" />
              Funil da meta
            </h2>
            <p className="text-xs text-gray-500">Quanto fazer em cada etapa para vender o que você quer no mês</p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-2">
            {veLoja && (
              <select aria-label="Meta de" className={`${seletor} max-w-[11rem] truncate`} value={vendedor} onChange={e => setVendedor(e.target.value)}>
                <option value="">Toda a loja</option>
                {funilAtual?.vendedores.map(v => (
                  <option key={v.id} value={v.id}>{v.nome || 'Sem nome'}</option>
                ))}
              </select>
            )}
            <select aria-label="Mês da meta" className={seletor} value={mes} onChange={e => setMes(e.target.value)}>
              {mesesDaMeta(mesAtual).map(m => <option key={m} value={m}>{nomeDoMes(m)}</option>)}
            </select>
          </div>
        </div>

        {isError || erroFunil ? (
          <Erro texto="Não foi possível carregar a meta." aoTentar={() => { if (erroFunil) recarregarFunil(); if (isError) refetch() }} />
        ) : isLoading || !funilAtual || meta === undefined ? (
          <Carregando />
        ) : !meta && !isAdmin ? (
          <p className="py-4 text-center text-sm text-gray-500">O gestor ainda não definiu a meta deste mês.</p>
        ) : (
          <Planejador key={`${mes}-${alvo ?? 'loja'}`} mes={mes} mesAtual={mesAtual} alvo={alvo} meta={meta} podeEditar={isAdmin} />
        )}
      </div>
    </section>
  )
}

function Erro({ texto, aoTentar }: { texto: string; aoTentar: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 py-6 text-center" role="alert">
      <p className="text-sm text-gray-600">{texto}</p>
      <button type="button" className={ds.button('secondary')} onClick={aoTentar}>Tentar novamente</button>
    </div>
  )
}

function Carregando() {
  return <div className="h-32 animate-pulse rounded-lg bg-gray-100" role="status" aria-label="Carregando meta" />
}

interface PlanejadorProps {
  mes: string
  mesAtual: string
  alvo: string | null
  meta: MetaFunil | null
  podeEditar: boolean
}

function Planejador({ mes, mesAtual, alvo, meta, podeEditar }: PlanejadorProps) {
  const { user } = useAuthContext()
  const { showSuccess, showError } = useToastContext()
  const queryClient = useQueryClient()
  const [texto, setTexto] = useState(meta ? String(meta.vendas) : '')
  const [taxas, setTaxas] = useState<TaxasManuais>(meta?.taxas ?? {})
  const [ajustando, setAjustando] = useState(false)

  const vendas = Number(texto) || 0
  const temMeta = vendas > 0
  const mudou = vendas !== (meta?.vendas ?? 0) || JSON.stringify(taxas) !== JSON.stringify(meta?.taxas ?? {})

  // Só lê o histórico quando há meta para calcular
  const { historico, erro, recarregar } = useHistoricoFunil(mesesDoHistorico(mes, mesAtual), alvo ?? '', temMeta)
  const { data: realizado } = useFunilComercial(mes, alvo ?? '', temMeta && mes <= mesAtual)

  const salvar = useMutation({
    mutationFn: () => (temMeta ? salvarMeta(mes, alvo, { vendas, taxas }) : removerMeta(mes, alvo)),
    onSuccess: () => {
      queryClient.setQueryData(['funil-meta', user?.id, mes, alvo ?? 'loja'], temMeta ? { vendas, taxas } : null)
      setAjustando(false)
      showSuccess(temMeta ? 'Meta salva' : 'Meta removida')
    },
    onError: err => {
      console.error('Erro ao salvar meta do funil:', err)
      showError('Não foi possível salvar a meta', 'Tente novamente.')
    }
  })

  const plano = temMeta && historico ? planejarMeta(vendas, historico, taxas) : null

  return (
    <>
      <form
        className="mb-3 flex flex-wrap items-center gap-2 text-sm text-gray-700"
        onSubmit={e => { e.preventDefault(); if (mudou) salvar.mutate() }}
      >
        <label htmlFor="funil-meta-vendas">{alvo ? 'Meta de vendas:' : 'A loja quer vender'}</label>
        {podeEditar ? (
          <input
            id="funil-meta-vendas"
            inputMode="numeric"
            autoComplete="off"
            placeholder="30"
            className="w-20 rounded-md border border-gray-300 px-2 py-1.5 text-center text-base font-semibold text-gray-900 focus:border-primary-500 focus:ring-primary-500"
            value={texto}
            onChange={e => setTexto(e.target.value.replace(/\D/g, '').slice(0, 4))}
          />
        ) : (
          <strong id="funil-meta-vendas" className="text-base text-gray-900">{numero(vendas)}</strong>
        )}
        <span>{vendas === 1 ? 'carro' : 'carros'} em {nomeDoMes(mes).toLowerCase()}</span>
        {podeEditar && mudou && (
          <button type="submit" className={ds.button('primary')} disabled={salvar.isPending}>
            {salvar.isPending ? 'Salvando...' : temMeta ? 'Salvar meta' : 'Remover meta'}
          </button>
        )}
        {podeEditar && plano && (
          <button type="button" className="text-xs font-medium text-primary-600 hover:underline" onClick={() => setAjustando(v => !v)}>
            {ajustando ? 'Fechar ajuste' : 'Ajustar taxas'}
          </button>
        )}
      </form>

      {!temMeta ? (
        <p className="py-2 text-sm text-gray-500">Digite quantos carros quer vender para ver quanto precisa fazer em cada etapa.</p>
      ) : erro ? (
        <Erro texto="Não foi possível carregar o histórico da loja." aoTentar={recarregar} />
      ) : !plano ? (
        <Carregando />
      ) : (
        <Plano
          plano={plano}
          mes={mes}
          realizado={mes <= mesAtual && realizado?.mes === mes ? realizado : null}
          taxas={taxas}
          aoMudarTaxas={ajustando ? setTaxas : null}
        />
      )}
    </>
  )
}

interface PlanoProps {
  plano: EtapaMeta[]
  mes: string
  realizado: FunilComercial | null
  taxas: TaxasManuais
  /** Presente só no modo de ajuste */
  aoMudarTaxas: ((taxas: TaxasManuais) => void) | null
}

function Plano({ plano, mes, realizado, taxas, aoMudarTaxas }: PlanoProps) {
  const etapasRealizadas = realizado ? montarEtapas(realizado) : null
  const fracao = fracaoDoMes(mes)
  const gargalo = etapasRealizadas && encontrarGargalo(plano, etapasRealizadas, fracao)
  const estimadas = plano.filter(e => e.origem === 'estimativa').map(e => e.nome.toLowerCase())

  return (
    <>
      <div className="flex flex-col md:flex-row md:items-stretch">
        {plano.map((etapa, i) => (
          <Fragment key={etapa.id}>
            {i > 0 && <Passagem etapa={etapa} taxas={taxas} aoMudarTaxas={aoMudarTaxas} />}
            <Etapa etapa={etapa} realizada={etapasRealizadas?.find(e => e.id === etapa.id)} />
          </Fragment>
        ))}
      </div>

      {gargalo && (
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <strong>Ponto de atenção: {gargalo.nome.toLowerCase()}.</strong>{' '}
          {fracao < 1
            ? `Para bater a meta, deveria ter ${numero(gargalo.esperado)} até hoje e tem ${numero(gargalo.realizado)}.`
            : `A meta pedia ${numero(gargalo.esperado)} e o mês fechou com ${numero(gargalo.realizado)}.`}
        </p>
      )}

      <p className="mt-3 text-xs text-gray-500">
        {estimadas.length < 4 && 'Calculado pelo que foi feito para cada venda nos últimos 3 meses fechados. '}
        {estimadas.length > 0 &&
          `Ainda há pouco registro de ${estimadas.join(', ').replace(/, ([^,]*)$/, ' e $1')}: o número é uma estimativa padrão.`}
        {aoMudarTaxas && ' Deixe a taxa em branco para voltar ao cálculo automático.'}
      </p>
    </>
  )
}

function Passagem({ etapa, taxas, aoMudarTaxas }: { etapa: EtapaMeta } & Pick<PlanoProps, 'taxas' | 'aoMudarTaxas'>) {
  const id = etapa.id as PassagemId
  const origem = etapa.origemTaxa && ORIGEM_TAXA[etapa.origemTaxa]
  return (
    <div className="flex items-center justify-center gap-1 py-1 text-primary-700 md:w-14 md:flex-col md:gap-0 md:py-0 lg:w-16">
      {aoMudarTaxas ? (
        <CampoTaxa
          rotulo={`Conversão para ${etapa.nome.toLowerCase()}, em %`}
          valor={taxas[id]}
          automatica={etapa.taxa}
          aoMudar={valor => {
            const novas = { ...taxas }
            if (valor === undefined) delete novas[id]
            else novas[id] = valor
            aoMudarTaxas(novas)
          }}
        />
      ) : (
        <span className="text-sm font-semibold">{formatarTaxa(etapa.taxa)}</span>
      )}
      {origem && (
        <span className={`text-[11px] leading-tight ${origem.cor}`} title={origem.explicacao}>{origem.rotulo}</span>
      )}
      <ChevronDownIcon className="h-4 w-4 text-gray-400 md:hidden" />
      <ChevronRightIcon className="hidden h-4 w-4 text-gray-400 md:block" />
    </div>
  )
}

interface CampoTaxaProps {
  rotulo: string
  valor: number | undefined
  automatica: number | null
  aoMudar: (valor: number | undefined) => void
}

function CampoTaxa({ rotulo, valor, automatica, aoMudar }: CampoTaxaProps) {
  const [texto, setTexto] = useState(valor === undefined ? '' : String(Math.round(valor * 1000) / 10).replace('.', ','))
  return (
    <input
      aria-label={rotulo}
      inputMode="decimal"
      autoComplete="off"
      placeholder={formatarTaxa(automatica)}
      className="w-14 rounded border border-gray-300 px-1 py-1 text-center text-xs text-gray-900 focus:border-primary-500 focus:ring-primary-500"
      value={texto}
      onChange={e => {
        const novo = e.target.value.replace(/[^\d,.]/g, '').slice(0, 5)
        setTexto(novo)
        const taxa = Number(novo.replace(',', '.')) / 100
        aoMudar(taxa >= 0.001 && taxa <= 1 ? taxa : undefined)
      }}
    />
  )
}

function Etapa({ etapa, realizada }: { etapa: EtapaMeta; realizada?: EtapaFunil }) {
  const medida = realizada?.situacao === 'ok'
  const falta = medida ? etapa.necessario - realizada.total : 0
  const progresso = medida && etapa.necessario > 0 ? Math.min(100, (realizada.total / etapa.necessario) * 100) : 0
  return (
    <div className="min-w-0 flex-1 rounded-lg border border-gray-100 bg-gray-50 px-2 py-2.5 text-center md:py-3">
      <p className="text-xs font-medium text-gray-600">{etapa.nome}</p>
      <p className="mt-0.5 text-xl font-bold text-gray-900 sm:text-2xl">
        {etapa.origem === 'estimativa' && <span title="Estimativa padrão">≈ </span>}
        {numero(etapa.necessario)}
      </p>
      {realizada && (medida ? (
        <>
          <div className="mx-auto mt-1.5 h-1.5 max-w-[8rem] overflow-hidden rounded-full bg-gray-200">
            <div className={`h-full rounded-full ${falta <= 0 ? 'bg-green-500' : 'bg-primary-500'}`} style={{ width: `${progresso}%` }} />
          </div>
          <p className="mt-1 text-xs text-gray-500">
            tem {numero(realizada.total)}{falta > 0 ? ` · faltam ${numero(falta)}` : ' · atingido'}
          </p>
        </>
      ) : (
        <p className="mt-1 text-xs text-gray-500">{realizada.situacao === 'calculando' ? 'Calculando' : 'Não medida'}</p>
      ))}
    </div>
  )
}
