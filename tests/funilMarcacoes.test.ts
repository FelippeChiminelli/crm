import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sugerirMarcacao } from '../src/utils/funilMarcacoes'

// Nomes reais de etapas usadas pelas lojas
const casos: [string, ReturnType<typeof sugerirMarcacao>][] = [
  ['Simulação', 'simulacao'],
  ['Simular', 'simulacao'],
  ['Simulação F&I', 'simulacao'],
  ['Visita Agendada', 'visita_agendada'],
  ['visitas agendadas', 'visita_agendada'],
  ['vista agendada', 'visita_agendada'],
  ['Agendamento', 'visita_agendada'],
  ['agendados', 'visita_agendada'],
  ['Visita realizada', 'visita_realizada'],
  ['Visita/Test Drive', 'visita_realizada'],
  ['test-drive', 'visita_realizada'],
  ['Visita não realizada', null],
  ['Aguardando simulação', null],
  ['Reunião agendada', null],
  ['Vistoria agendada', null],
  ['Avaliação agendada', null],
  ['Pagamento à vista', null],
  ['Negociação', null]
]

describe('sugerirMarcacao', () => {
  for (const [nome, esperado] of casos) {
    it(`${nome} → ${esperado ?? 'nenhuma'}`, () => assert.equal(sugerirMarcacao(nome), esperado))
  }
})
