import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { FiSimulacao } from '../src/features/fi/types'
import { ORIENTACAO_ERRO, seloDe } from '../src/features/fi/utils/situacao'

const computador = {
  id: 'sim-1',
  lote_id: 'lote-1',
  lead_id: 'lead-1',
  banco: '623',
  status: 'erro',
  entrada: { negociacao: { cpf: '', placa: '', valor_veiculo: '' } },
  resultado: null,
  erro: 'O Pan bloqueia o acesso pela internet do servidor. Deixe o computador da loja conectado ao Aucta Agente e simule de novo.',
  erro_tipo: 'computador',
  iniciado_em: null,
  concluido_em: null,
  created_at: '2026-12-29T18:49:00Z'
} as FiSimulacao

describe('erro de computador desconectado', () => {
  it('no card, diz computador desconectado e não chama de instabilidade', () => {
    const titulo = ORIENTACAO_ERRO.computador.titulo
    assert.match(titulo, /computador desconectado/i)
    assert.doesNotMatch(titulo, /instabilidade/i)
  })

  it('na lista, o selo continua computador desconectado', () => {
    assert.equal(seloDe(computador).rotulo, 'Computador desconectado')
  })
})
