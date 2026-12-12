import type { FiSimulacao, ResultadoSimulacao } from '../types'
import { emAndamento, resultadoDe } from './situacao'

export interface Aprovada {
  simulacao: FiSimulacao
  resultado: ResultadoSimulacao
}

export interface LinhaComparativo {
  prazo: number
  /** Parcela de cada banco aprovado, na mesma ordem de `aprovadas`; null quando o banco não oferece o prazo. */
  valores: (number | null)[]
  menor: number | null
}

const menorParcela = (resultado: ResultadoSimulacao) =>
  Math.min(...resultado.parcelas.map((p) => Number(p.valor)).filter(Number.isFinite))

/** Bancos que aprovaram com ao menos uma parcela, da menor parcela para a maior. */
export function aprovadasPorParcela(simulacoes: FiSimulacao[]): Aprovada[] {
  return simulacoes
    .map((simulacao) => ({ simulacao, resultado: resultadoDe(simulacao) }))
    .filter((a): a is Aprovada => a.resultado?.status === 'aprovado' && a.resultado.parcelas.length > 0)
    .sort((a, b) => menorParcela(a.resultado) - menorParcela(b.resultado))
}

/** Uma linha por prazo oferecido por algum banco, do maior para o menor. `menor` só existe quando dois ou mais bancos oferecem o prazo. */
export function linhasComparativo(aprovadas: Aprovada[]): LinhaComparativo[] {
  const prazos = [...new Set(aprovadas.flatMap((a) => a.resultado.parcelas.map((p) => p.prazo)))].sort((a, b) => b - a)
  return prazos.map((prazo) => {
    const valores = aprovadas.map((a) => {
      const parcela = a.resultado.parcelas.find((p) => p.prazo === prazo)
      return parcela ? Number(parcela.valor) : null
    })
    const existentes = valores.filter((v): v is number => v !== null)
    return { prazo, valores, menor: existentes.length > 1 ? Math.min(...existentes) : null }
  })
}

function peso(simulacao: FiSimulacao): number {
  const resultado = resultadoDe(simulacao)
  if (simulacao.status === 'aguardando_versao' || simulacao.status === 'aguardando_codigo') return 0
  if (resultado?.status === 'aprovado') return 1
  if (resultado?.status === 'reprovado') return 2
  if (emAndamento(simulacao)) return 3
  return 4
}

/** Versão a escolher ou código a informar no topo; depois aprovados (menor parcela antes), reprovados,
 * os que ainda simulam e, por último, erros e cancelados. */
export function ordenarResultados(simulacoes: FiSimulacao[]): FiSimulacao[] {
  const posicao = new Map(aprovadasPorParcela(simulacoes).map((a, i) => [a.simulacao.id, i]))
  return [...simulacoes].sort(
    (a, b) => peso(a) - peso(b) || (posicao.get(a.id) ?? 0) - (posicao.get(b.id) ?? 0) || a.banco.localeCompare(b.banco)
  )
}
