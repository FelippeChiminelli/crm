import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formatCurrency } from '../src/utils/validation'
import { montarMensagemVeiculo } from '../src/components/estoque/mensagemVeiculo'

describe('montarMensagemVeiculo', () => {
  it('monta a ficha comercial sem a placa', () => {
    const texto = montarMensagemVeiculo({
      titulo_veiculo: 'Onix LT 1.0',
      marca_veiculo: 'Chevrolet',
      modelo_veiculo: 'Onix',
      ano_fabric_veiculo: 2019,
      ano_veiculo: 2020,
      color_veiculo: 'Prata',
      combustivel_veiculo: 'Flex',
      cambio_veiculo: 'Automático',
      quilometragem_veiculo: 45000,
      price_veiculo: 62900,
      promotion_price: 59900,
      accessories_veiculo: 'Ar-condicionado',
      plate_veiculo: 'ABC1D23'
    })

    assert.equal(
      texto,
      [
        'Onix LT 1.0',
        'Marca: Chevrolet',
        'Modelo: Onix',
        'Ano: 2019/2020',
        'Cor: Prata',
        'Combustível: Flex',
        'Câmbio: Automático',
        'Quilometragem: 45.000 km',
        `Preço: ${formatCurrency(62900)}`,
        `Preço promocional: ${formatCurrency(59900)}`,
        'Acessórios: Ar-condicionado'
      ].join('\n')
    )
    assert.equal(texto.includes('ABC1D23'), false)
  })

  it('omite campos vazios e a promoção zerada', () => {
    const texto = montarMensagemVeiculo({
      marca_veiculo: 'Fiat',
      modelo_veiculo: 'Argo',
      ano_veiculo: 2022,
      price_veiculo: 70000,
      promotion_price: 0,
      color_veiculo: '   '
    })

    assert.equal(
      texto,
      ['Fiat Argo', 'Marca: Fiat', 'Modelo: Argo', 'Ano: 2022', `Preço: ${formatCurrency(70000)}`].join('\n')
    )
  })

  it('devolve vazio quando não há dados para a ficha', () => {
    assert.equal(montarMensagemVeiculo({}), '')
  })
})
