import { useState } from 'react'
import { ArrowPathIcon, ExclamationTriangleIcon } from '@heroicons/react/24/outline'
import type { FiSimulacao, ResultadoSimulacao } from '../types'
import { cronometro, moeda } from '../utils/formatacao'
import { corDaRegua, mensagemSemCorDaRegua, seloDaRegua } from '../utils/corRegua'
import { avisoCodigoDe, emAndamento, opcoesVersaoDe, pedindoCodigo, resultadoDe, seloDe, temDetalhes } from '../utils/situacao'
import { valorFinanciadoDoCard } from '../utils/valorFinanciado'
import { CaixaErro } from './CaixaErro'
import { CodigoAcesso } from './CodigoAcesso'
import { DetalhesResultado } from './DetalhesResultado'
import { EscolhaVersao } from './EscolhaVersao'
import { LogoBanco } from './LogoBanco'
import { OpcoesParcelas } from './OpcoesParcelas'

interface CardBancoProps {
  simulacao: FiSimulacao
  nomeBanco: string
}

/** Resposta de um banco: resumo da negociação, parcelas, avisos e erros. */
export function CardBanco({ simulacao, nomeBanco }: CardBancoProps) {
  const [detalhes, setDetalhes] = useState(false)
  const selo = seloDe(simulacao)
  const resultado = resultadoDe(simulacao)
  const aprovado = resultado?.status === 'aprovado'
  const corRegua = aprovado ? corDaRegua(simulacao.banco, resultado?.mensagem) : null
  const seloRegua = corRegua ? seloDaRegua(corRegua) : null
  const aviso = mensagemSemCorDaRegua(resultado?.mensagem)

  return (
    <div className="rounded-xl border border-gray-200 bg-white">
      <div className="flex items-center justify-between gap-2 border-b border-gray-100 px-4 py-3">
        <div className="flex items-center gap-3 min-w-0">
          <LogoBanco codigo={simulacao.banco} nome={nomeBanco} tamanho="sm" />
          <h3 className="font-semibold text-gray-900 truncate">{nomeBanco}</h3>
        </div>
        <div className="flex flex-shrink-0 items-center gap-1.5">
          <span className={`px-2.5 py-1 text-xs font-semibold rounded-md ${selo.classe}`}>{selo.rotulo}</span>
          {seloRegua && (
            <span className={`px-2.5 py-1 text-xs font-semibold rounded-md ${seloRegua.classe}`}>{seloRegua.rotulo}</span>
          )}
        </div>
      </div>

      <div className="px-4 py-3 space-y-3">
        <Resumo simulacao={simulacao} resultado={resultado} />

        {pedindoCodigo(simulacao) && (
          <CodigoAcesso simulacaoId={simulacao.id} nomeBanco={nomeBanco} aviso={avisoCodigoDe(simulacao)} />
        )}
        {emAndamento(simulacao) && !pedindoCodigo(simulacao) && (
          <p className="flex items-center gap-2 text-sm text-blue-700">
            <ArrowPathIcon className="w-4 h-4 animate-spin" />
            {simulacao.status === 'pendente' ? 'Na fila...' : 'Consultando o banco...'}
          </p>
        )}
        {simulacao.status === 'erro' && <CaixaErro simulacao={simulacao} />}
        {simulacao.status === 'aguardando_versao' && (
          <EscolhaVersao simulacaoId={simulacao.id} opcoes={opcoesVersaoDe(simulacao)} />
        )}
        {resultado?.status === 'reprovado' && resultado.mensagem && (
          <p className="text-sm font-semibold text-red-700">{resultado.mensagem}</p>
        )}

        {aprovado && (
          <>
            <OpcoesParcelas parcelas={resultado.parcelas} prazoSelecionado={resultado.prazo_selecionado} />
            {aviso && (
              <p className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-2.5 text-xs text-amber-900">
                <ExclamationTriangleIcon className="h-4 w-4 flex-shrink-0 text-amber-600" />
                {aviso}
              </p>
            )}
            {temDetalhes(resultado) ? (
              <>
                <button onClick={() => setDetalhes((v) => !v)} className="text-xs font-medium text-primary-600 hover:underline">
                  {detalhes ? 'Ocultar taxas, retorno, seguros e tarifas' : 'Ver taxas, retorno, seguros e tarifas'}
                </button>
                {detalhes && <DetalhesResultado resultado={resultado} />}
              </>
            ) : (
              <p className="text-xs text-gray-500">O {nomeBanco} não informa taxas, seguros e tarifas na simulação.</p>
            )}
          </>
        )}
      </div>

      <Rodape simulacao={simulacao} />
    </div>
  )
}

/** Valores da negociação; quando o banco responde, valem os dele. */
function Resumo({ simulacao, resultado }: { simulacao: FiSimulacao; resultado: ResultadoSimulacao | null }) {
  const negociacao = simulacao.entrada.negociacao
  const valor = resultado?.valor_veiculo ?? negociacao.valor_veiculo
  const entrada = resultado?.entrada ?? negociacao.entrada ?? null
  const financiado = valorFinanciadoDoCard(simulacao.banco, resultado, valor, entrada)

  const linhas: [string, string, string?, string?][] = [
    ['Veículo', resultado?.veiculo ?? negociacao.placa],
    ['Valor do veículo', moeda(valor)],
    ['Entrada do cliente', moeda(entrada), 'text-green-700 font-semibold'],
    ['Entrada mínima', moeda(resultado?.entrada_minima)],
    ['Valor financiado', moeda(financiado), 'text-sm font-bold text-green-700', 'font-semibold text-green-700']
  ]

  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-xs">
      {linhas.map(([rotulo, valorLinha, classe, classeRotulo]) => (
        <div key={rotulo} className="contents">
          <dt className={classeRotulo ?? 'text-gray-500'}>{rotulo}</dt>
          <dd className={`truncate ${classe ?? 'text-gray-800'}`}>{valorLinha}</dd>
        </div>
      ))}
    </dl>
  )
}

function Rodape({ simulacao }: { simulacao: FiSimulacao }) {
  if (!simulacao.concluido_em) return null
  const duracao = simulacao.iniciado_em
    ? cronometro(new Date(simulacao.concluido_em).getTime() - new Date(simulacao.iniciado_em).getTime())
    : null
  return (
    <p className="border-t border-gray-100 px-4 py-2 text-[11px] text-gray-400">
      Simulado em {new Date(simulacao.concluido_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
      {duracao && ` · levou ${duracao}`}
    </p>
  )
}
