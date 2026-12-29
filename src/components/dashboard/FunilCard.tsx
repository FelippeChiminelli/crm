import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FunnelIcon } from '@heroicons/react/24/outline'
import { useAuthContext } from '../../contexts/AuthContext'
import { useToastContext } from '../../contexts/ToastContext'
import { useFunilComercial, useHistoricoFunil } from '../../hooks/useFunilComercial'
import { buscarMeta, removerMeta, salvarMeta, type MetaFunil } from '../../services/funilMetaService'
import { ds } from '../../utils/designSystem'
import { mesesDoFunil, montarEtapas, nomeDoMes, type FunilComercial } from '../../utils/funilComercial'
import {
  encontrarGargalo,
  fracaoDoMes,
  mesesDaMeta,
  mesesDoHistorico,
  planejarMeta,
  type EtapaMeta,
  type TaxasManuais
} from '../../utils/funilMeta'
import { FunilEtapas } from './FunilEtapas'

const seletor = 'rounded-md border border-gray-300 bg-white py-2 pl-2 pr-8 sm:py-1.5 text-xs sm:text-sm text-gray-700 focus:border-primary-500 focus:ring-primary-500'
const numero = (n: number) => n.toLocaleString('pt-BR')

/** Funil do mês: o que foi feito em cada etapa e quanto falta para a meta de vendas. */
export function FunilCard() {
  const { user, isAdmin } = useAuthContext()
  const passados = mesesDoFunil()
  const mesAtual = passados[0].valor
  const futuros = mesesDaMeta(mesAtual).filter(m => m > mesAtual).reverse()
  const [mes, setMes] = useState(mesAtual)
  const [vendedor, setVendedor] = useState('')
  const futuro = mes > mesAtual

  // Diz se a pessoa vê a loja e quem são os vendedores, inclusive em mês futuro
  const base = useFunilComercial(mesAtual, '')
  const funil = useFunilComercial(mes, vendedor, !futuro)
  const veLoja = base.data?.ve_loja ?? false
  // Quem não vê a loja só tem a própria meta
  const alvo = veLoja ? vendedor || null : user?.id ?? null

  const { data: meta, isError: erroMeta, refetch: recarregarMeta } = useQuery({
    queryKey: ['funil-meta', user?.id, mes, alvo ?? 'loja'],
    queryFn: () => buscarMeta(mes, alvo),
    enabled: Boolean(user?.id && base.data),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false
  })

  const realizado = futuro ? null : funil.data ?? null
  const erro = base.isError || (!futuro && funil.isError)
  const trocando = !futuro && funil.isPlaceholderData

  return (
    <section className={ds.card()} aria-labelledby="funil-titulo">
      <div className="p-3 sm:p-4">
        <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 id="funil-titulo" className="flex items-center gap-2 text-sm font-semibold text-gray-900 sm:text-base">
              <FunnelIcon className="h-5 w-5 text-primary-600" />
              Funil comercial
            </h2>
            <p className="text-xs text-gray-500">
              {base.data && !veLoja ? 'Seus números e sua meta no mês' : 'O que foi feito em cada etapa e quanto falta para a meta'}
            </p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-2">
            {veLoja && (
              <select aria-label="Vendedor" className={`${seletor} min-w-0 flex-grow basis-32 truncate sm:max-w-[11rem] sm:flex-none sm:basis-auto`} value={vendedor} onChange={e => setVendedor(e.target.value)}>
                <option value="">Toda a loja</option>
                {base.data?.vendedores.map(v => (
                  <option key={v.id} value={v.id}>{v.nome || 'Sem nome'}</option>
                ))}
              </select>
            )}
            <select aria-label="Mês" className={`${seletor} min-w-0 flex-grow basis-[10.5rem] sm:flex-none sm:basis-auto`} value={mes} onChange={e => setMes(e.target.value)}>
              {[...futuros, ...passados.map(m => m.valor)].map(m => (
                <option key={m} value={m}>{nomeDoMes(m).replace(' de ', ' ')}</option>
              ))}
            </select>
          </div>
        </div>

        {erro ? (
          <Erro
            texto="Não foi possível carregar o funil."
            aoTentar={() => { if (base.isError) base.refetch(); if (funil.isError) funil.refetch() }}
          />
        ) : !base.data || (!futuro && !realizado) ? (
          <div className="h-[30rem] animate-pulse rounded-lg bg-gray-100 md:h-40" role="status" aria-label="Carregando funil" />
        ) : (
          <div className={trocando ? 'opacity-50 transition-opacity' : 'transition-opacity'} aria-busy={trocando}>
            {erroMeta && (
              <p className="mb-3 text-sm text-gray-600" role="alert">
                Não foi possível carregar a meta.{' '}
                <button type="button" className="font-medium text-primary-600 hover:underline" onClick={() => recarregarMeta()}>Tentar novamente</button>
              </p>
            )}
            {/* A chave recomeça o formulário ao trocar de mês ou vendedor e quando a meta chega */}
            <FunilComMeta
              key={`${mes}-${alvo ?? 'loja'}-${meta !== undefined}`}
              mes={mes}
              mesAtual={mesAtual}
              alvo={alvo}
              realizado={realizado}
              meta={meta}
              podeEditar={isAdmin && mesesDaMeta(mesAtual).includes(mes)}
            />
          </div>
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

interface FunilComMetaProps {
  mes: string
  mesAtual: string
  alvo: string | null
  /** null em mês futuro */
  realizado: FunilComercial | null
  /** undefined enquanto carrega; null sem meta */
  meta: MetaFunil | null | undefined
  podeEditar: boolean
}

function FunilComMeta({ mes, mesAtual, alvo, realizado, meta, podeEditar }: FunilComMetaProps) {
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
  const plano = temMeta && historico ? planejarMeta(vendas, historico, taxas) : null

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

  return (
    <>
      {meta !== undefined && (podeEditar || meta) && (
        <form
          className="mb-3 flex flex-wrap items-center gap-2 text-sm text-gray-700"
          onSubmit={e => { e.preventDefault(); if (mudou) salvar.mutate() }}
        >
          <label htmlFor="funil-meta-vendas">Meta de vendas:</label>
          {podeEditar ? (
            <input
              id="funil-meta-vendas"
              inputMode="numeric"
              autoComplete="off"
              placeholder="30"
              className="w-16 rounded-md sm:w-20 border border-gray-300 px-2 py-1.5 text-center text-base font-semibold text-gray-900 focus:border-primary-500 focus:ring-primary-500"
              value={texto}
              onChange={e => setTexto(e.target.value.replace(/\D/g, '').slice(0, 4))}
            />
          ) : (
            <strong id="funil-meta-vendas" className="text-base text-gray-900">{numero(vendas)}</strong>
          )}
          <span>
            {vendas === 1 ? 'carro' : 'carros'}
            <span className="hidden sm:inline"> em {nomeDoMes(mes).toLowerCase()}</span>
          </span>
          {podeEditar && mudou && (
            <button type="submit" className={ds.button('primary')} disabled={salvar.isPending}>
              {salvar.isPending ? 'Salvando...' : temMeta ? 'Salvar meta' : 'Remover meta'}
            </button>
          )}
          {podeEditar && plano && (
            <button type="button" className="min-h-[44px] text-xs font-medium text-primary-600 hover:underline sm:min-h-0" onClick={() => setAjustando(v => !v)}>
              {ajustando ? 'Fechar ajuste' : 'Ajustar taxas'}
            </button>
          )}
        </form>
      )}

      {(realizado || plano) && (
        <FunilEtapas realizado={realizado} plano={plano} taxas={taxas} aoMudarTaxas={ajustando ? setTaxas : null} />
      )}

      {meta !== undefined && !temMeta && (podeEditar || !realizado) && (
        <p className="mt-3 text-sm text-gray-500">
          {podeEditar
            ? 'Digite quantos carros quer vender para ver quanto precisa fazer em cada etapa.'
            : 'O gestor ainda não definiu a meta deste mês.'}
        </p>
      )}
      {temMeta && !plano && (erro ? (
        <Erro texto="Não foi possível calcular a meta." aoTentar={recarregar} />
      ) : (
        <p className="mt-3 text-sm text-gray-500" role="status">Calculando quanto falta para a meta...</p>
      ))}
      <Observacoes mes={mes} realizado={realizado} plano={plano} ajustando={ajustando} />
    </>
  )
}

interface ObservacoesProps {
  mes: string
  realizado: FunilComercial | null
  plano: EtapaMeta[] | null
  ajustando: boolean
}

function Observacoes({ mes, realizado, plano, ajustando }: ObservacoesProps) {
  const etapas = realizado && montarEtapas(realizado)
  const fracao = fracaoDoMes(mes)
  const gargalo = plano && etapas && encontrarGargalo(plano, etapas, fracao)
  const estimadas = plano?.filter(e => e.origem === 'estimativa').map(e => e.nome.toLowerCase()) ?? []
  const passaDeCem = [...(etapas ?? []), ...(plano ?? [])].some(e => e.taxa !== null && Math.round(e.taxa * 100) > 100)

  const notas = [
    plano && estimadas.length < 4 && 'Meta calculada pelo que foi feito para cada venda nos últimos 3 meses fechados.',
    estimadas.length > 0 &&
      `Ainda há pouco registro de ${estimadas.join(', ').replace(/, ([^,]*)$/, ' e $1')}: a meta usa uma estimativa padrão.`,
    passaDeCem && 'Taxas acima de 100% acontecem quando a etapa recebe leads de meses anteriores ou que pularam a etapa de antes.',
    ajustando && 'Deixe a taxa em branco para voltar ao cálculo automático.'
  ].filter(Boolean)

  return (
    <>
      {gargalo && (
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <strong>Ponto de atenção: {gargalo.nome.toLowerCase()}.</strong>{' '}
          {fracao < 1
            ? `Para bater a meta, deveria ter ${numero(gargalo.esperado)} até hoje e tem ${numero(gargalo.realizado)}.`
            : `A meta pedia ${numero(gargalo.esperado)} e o mês fechou com ${numero(gargalo.realizado)}.`}
        </p>
      )}
      {notas.length > 0 && <p className="mt-3 text-xs text-gray-500">{notas.join(' ')}</p>}
    </>
  )
}
