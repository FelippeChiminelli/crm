import type { ResultadoSimulacao } from '../types'

/** Bancos cujo "valor financiado" do portal já soma seguro, tarifas e IOF.
 *  No card vale o crédito do veículo, para fechar com a entrada. */
const BANCOS_FINANCIADO_SEM_EXTRAS = new Set(['237', '336', '422', '655'])

/** No card, o financiado fecha com a entrada e o valor do veículo.
 *  Simulações antigas do Bradesco, do C6, do Safra e do BV gravaram o total com extras;
 *  nesses casos vale o valor liberado / solicitado do veículo. */
export function valorFinanciadoDoCard(
  banco: string,
  resultado: ResultadoSimulacao | null,
  valorVeiculo: string | number | null | undefined,
  entrada: string | number | null | undefined
): string | null {
  if (BANCOS_FINANCIADO_SEM_EXTRAS.has(banco) && resultado?.valor_liberado) return resultado.valor_liberado
  if (resultado?.valor_financiado) return resultado.valor_financiado
  if (entrada != null && entrada !== '' && valorVeiculo != null && valorVeiculo !== '') {
    return String(Number(valorVeiculo) - Number(entrada))
  }
  return null
}
