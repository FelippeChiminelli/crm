import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { corDaRegua, mensagemSemCorDaRegua, seloDaRegua } from '../src/features/fi/utils/corRegua'

describe('corDaRegua', () => {
  it('lê a cor da frase nova do Safra', () => {
    assert.equal(corDaRegua('422', 'Pré-analisado. A entrada apresentada no card está na régua verde.'), 'verde')
    assert.equal(corDaRegua('422', 'A entrada apresentada no card está na régua azul.'), 'azul')
    assert.equal(corDaRegua('422', 'A entrada apresentada no card está na régua cinza.'), 'cinza')
  })

  it('lê a cor da frase nova do Carbank', () => {
    assert.equal(corDaRegua('393', 'Sujeito à análise. A entrada apresentada no card está na régua laranja.'), 'laranja')
    assert.equal(corDaRegua('393', 'A entrada apresentada no card está na régua azul.'), 'azul')
    assert.equal(corDaRegua('393', 'A entrada apresentada no card está na régua cinza.'), 'cinza')
  })

  it('não mistura as cores dos dois bancos', () => {
    assert.equal(corDaRegua('422', 'A entrada apresentada no card está na régua laranja.'), null)
    assert.equal(corDaRegua('393', 'A entrada apresentada no card está na régua verde.'), null)
    assert.equal(corDaRegua('237', 'A entrada apresentada no card está na régua verde.'), null)
  })

  it('reconhece a cor nas mensagens antigas de cada banco', () => {
    assert.equal(corDaRegua('422', 'Pré-analisado pelo Safra com menor chance de aprovação.'), 'cinza')
    assert.equal(corDaRegua('422', 'Pré-analisado pelo Safra com boa chance de aprovação.'), 'verde')
    assert.equal(corDaRegua('393', 'A régua do Aprova+ do Carbank indica baixa probabilidade de aprovação com esta entrada.'), 'cinza')
    assert.equal(corDaRegua('393', 'Sujeito à análise de crédito no Aprova+ do Carbank: as parcelas não são uma aprovação.'), 'laranja')
    assert.equal(corDaRegua('393', 'Crédito pré-aprovado pelo Aprova+ do Carbank.'), 'azul')
  })
})

describe('mensagemSemCorDaRegua', () => {
  it('tira só a frase da cor e mantém o restante do aviso', () => {
    const texto = mensagemSemCorDaRegua(
      'Pré-analisado pelo Safra com boa chance de aprovação. Valores com seguro incluído. A entrada apresentada no card está na régua verde.'
    )
    assert.equal(texto, 'Pré-analisado pelo Safra com boa chance de aprovação. Valores com seguro incluído.')
  })
})

describe('seloDaRegua', () => {
  it('monta a etiqueta com o nome da cor', () => {
    assert.equal(seloDaRegua('laranja').rotulo, 'Régua laranja')
    assert.equal(seloDaRegua('verde').rotulo, 'Régua verde')
  })
})
