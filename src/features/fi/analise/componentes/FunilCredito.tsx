import { ChevronRightIcon } from '@heroicons/react/24/outline'
import { moeda } from '../../utils/formatacao'
import { formatarTaxa, taxaAprovacao } from '../periodos'
import type { AnaliseFi } from '../tipos'

interface Etapa {
  rotulo: string
  valor: number
  detalhe: string
  fundo: string
}

function porcento(parte: number, todo: number): string {
  return formatarTaxa(todo > 0 ? (parte / todo) * 100 : null)
}

function etapas({ totais, clientes }: AnaliseFi): { lista: Etapa[]; passagens: string[] } {
  const respostas = totais.aprovadas + totais.reprovadas
  const porCliente = clientes.total ? (totais.simulacoes / clientes.total).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '—'
  return {
    lista: [
      { rotulo: 'Clientes', valor: clientes.total, detalhe: `${clientes.aprovados} com aprovação`, fundo: 'bg-primary-50' },
      { rotulo: 'Simulações', valor: totais.simulacoes, detalhe: `${totais.erros} com erro · ${totais.andamento} em andamento`, fundo: 'bg-primary-100/70' },
      { rotulo: 'Respostas', valor: respostas, detalhe: `${totais.reprovadas} reprovações`, fundo: 'bg-primary-100' },
      { rotulo: 'Aprovações', valor: totais.aprovadas, detalhe: `taxa de ${formatarTaxa(taxaAprovacao(totais.aprovadas, totais.reprovadas))}`, fundo: 'bg-primary-500 text-white' }
    ],
    passagens: [`${porCliente} por cliente`, `${porcento(respostas, totais.simulacoes)} responderam`, `${porcento(totais.aprovadas, respostas)} aprovaram`]
  }
}

/** O caminho do período, do cliente à aprovação, com a passagem entre cada etapa; embaixo, os valores aprovados. */
export function FunilCredito({ analise }: { analise: AnaliseFi }) {
  const { lista, passagens } = etapas(analise)
  const { totais, clientes } = analise
  const valores = [
    { rotulo: 'Volume aprovado', valor: moeda(clientes.volume_aprovado), dica: 'Maior aprovação de cada cliente' },
    { rotulo: 'Financiado médio', valor: moeda(totais.financiado_medio) },
    { rotulo: 'Parcela média', valor: moeda(totais.parcela_media) },
    { rotulo: 'Taxa média', valor: totais.taxa_media === null ? '—' : `${totais.taxa_media.toLocaleString('pt-BR')}% a.m.` }
  ]

  return (
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <div className="flex flex-col gap-2 p-3 sm:p-4 md:flex-row md:items-stretch">
        {lista.map((etapa, i) => (
          <div key={etapa.rotulo} className="flex flex-1 flex-col gap-2 md:flex-row md:items-center">
            <div className={`flex-1 rounded-xl px-4 py-3 ${etapa.fundo}`}>
              <p className="text-xs font-semibold uppercase tracking-wide opacity-70">{etapa.rotulo}</p>
              <p className="text-3xl font-bold leading-tight">{etapa.valor}</p>
              <p className="text-xs opacity-70">{etapa.detalhe}</p>
            </div>
            {passagens[i] && (
              <div className="flex items-center justify-center gap-1 text-[11px] font-medium text-gray-500 md:w-20 md:flex-col">
                <ChevronRightIcon className="h-4 w-4 rotate-90 text-primary-400 md:rotate-0" />
                <span className="text-center leading-tight">{passagens[i]}</span>
              </div>
            )}
          </div>
        ))}
      </div>
      <dl className="grid grid-cols-2 divide-gray-100 border-t border-gray-100 lg:grid-cols-4 lg:divide-x">
        {valores.map(({ rotulo, valor, dica }) => (
          <div key={rotulo} className="px-4 py-3" title={dica}>
            <dt className="text-xs text-gray-500">{rotulo}</dt>
            <dd className="text-lg font-semibold text-gray-900">{valor}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
