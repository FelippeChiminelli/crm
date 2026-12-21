import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { ResultadoSimulacao } from '../src/features/fi/types'
import { valorFinanciadoDoCard } from '../src/features/fi/utils/valorFinanciado'

const SAFRA: ResultadoSimulacao = {
  status: 'aprovado',
  mensagem: null,
  veiculo: null,
  valor_veiculo: '96900.00',
  entrada: '38760.00',
  entrada_minima: null,
  entrada_maxima: null,
  valor_liberado: '58140.00',
  valor_financiado: '68757.82',
  prazo_selecionado: 60,
  parcelas: [],
  taxa_mensal: null,
  taxa_anual: null,
  cet_mensal: null,
  cet_anual: null,
  seguros: [],
  tarifas: [],
  primeiro_vencimento: null,
  tabela_comercial: null,
  retorno: null
}

describe('valorFinanciadoDoCard', () => {
  it('no Safra mostra o crédito do veículo, sem seguros, tarifas e IOF', () => {
    assert.equal(valorFinanciadoDoCard('422', SAFRA, '96900.00', '38760.00'), '58140.00')
  })

  it('no C6 mostra o valor liberado, sem seguros, tarifas e IOF', () => {
    assert.equal(valorFinanciadoDoCard('336', SAFRA, '96900.00', '38760.00'), '58140.00')
  })

  it('no Bradesco e no BV continua usando o valor liberado', () => {
    assert.equal(valorFinanciadoDoCard('237', SAFRA, '96900.00', '38760.00'), '58140.00')
    assert.equal(valorFinanciadoDoCard('655', SAFRA, '96900.00', '38760.00'), '58140.00')
  })

  it('nos outros bancos mantém o financiado informado', () => {
    assert.equal(valorFinanciadoDoCard('341', SAFRA, '96900.00', '38760.00'), '68757.82')
  })
})
