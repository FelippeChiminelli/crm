import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { agenteDesconectado, TEXTO_MODAL_AGENTE_DESCONECTADO } from '../src/features/fi/utils/avisoAgente'

describe('aviso de agente ao simular', () => {
  it('conectado segue sem aviso', () => {
    assert.equal(agenteDesconectado('conectado'), false)
  })

  it('desligado e nao instalado pedem aviso', () => {
    assert.equal(agenteDesconectado('desligado'), true)
    assert.equal(agenteDesconectado('nao_instalado'), true)
  })

  it('o modal fala em computador desconectado', () => {
    assert.match(TEXTO_MODAL_AGENTE_DESCONECTADO.titulo, /computador desconectado/i)
    assert.match(TEXTO_MODAL_AGENTE_DESCONECTADO.mensagem, /Aucta Agente/i)
    assert.match(TEXTO_MODAL_AGENTE_DESCONECTADO.mensagem, /continuar/i)
  })
})
