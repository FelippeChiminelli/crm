import type { ResultadoSimulacao } from '../types'

const BRADESCO = '237'

/** No card, o financiado fecha com a entrada e o valor do veículo.
 *  Simulações antigas do Bradesco gravaram o total com seguro, tarifas e IOF;
 *  nesses casos vale o valor solicitado do veículo. */
export function valorFinanciadoDoCard(
  banco: string,
  resultado: ResultadoSimulacao | null,
  valorVeiculo: string | number | null | undefined,
  entrada: string | number | null | undefined
): string | null {
  if (banco === BRADESCO && resultado?.valor_liberado) return resultado.valor_liberado
  if (resultado?.valor_financiado) return resultado.valor_financiado
  if (entrada != null && entrada !== '' && valorVeiculo != null && valorVeiculo !== '') {
    return String(Number(valorVeiculo) - Number(entrada))
  }
  return null
}
