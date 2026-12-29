import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Task } from '../src/types'
import { situacaoDoPrazo } from '../src/utils/prazo'
import { resumirSemResposta, type ConversaRecente } from '../src/utils/semResposta'

const agora = new Date('2026-12-29T18:00:00Z') // 15h em Brasília
const tarefa = (campos: Partial<Task>) => ({ status: 'pendente', due_date: '2026-12-29T00:00:00+00:00', ...campos }) as Task

describe('situacaoDoPrazo', () => {
  it('conta como de hoje a tarefa com prazo hoje, sem horário ou mais tarde', () => {
    assert.equal(situacaoDoPrazo(tarefa({}), agora), 'vence_hoje')
    assert.equal(situacaoDoPrazo(tarefa({ due_time: '16:00:00' }), agora), 'vence_hoje')
  })
  it('atrasa pelo prazo, mesmo com o status ainda pendente', () => {
    assert.equal(situacaoDoPrazo(tarefa({ due_time: '14:00:00' }), agora), 'atrasada')
    assert.equal(situacaoDoPrazo(tarefa({ due_date: '2026-12-28T00:00:00+00:00' }), agora), 'atrasada')
  })
  it('usa o dia de Brasília à noite', () => {
    assert.equal(situacaoDoPrazo(tarefa({}), new Date('2026-12-30T01:00:00Z')), 'vence_hoje')
  })
  it('ignora terminadas, futuras e sem prazo', () => {
    assert.equal(situacaoDoPrazo(tarefa({ status: 'concluida', due_date: '2026-12-01' }), agora), null)
    assert.equal(situacaoDoPrazo(tarefa({ due_date: '2026-12-30T00:00:00+00:00' }), agora), null)
    assert.equal(situacaoDoPrazo(tarefa({ due_date: undefined }), agora), null)
  })
})

describe('resumirSemResposta', () => {
  const conversa = (campos: Partial<ConversaRecente>): ConversaRecente =>
    ({ id: 'c', instance_id: 'a', lead_id: null, fone: null, ultima: 'outbound', ...campos })

  it('conta só quem escreveu por último, uma vez por número', () => {
    assert.deepEqual(resumirSemResposta([
      conversa({ id: '1', lead_id: 'x' }),
      conversa({ id: '2', lead_id: 'x' }),
      conversa({ id: '3', instance_id: 'b', fone: '11 9' }),
      conversa({ id: '4', instance_id: 'b', fone: '12 9' }),
      conversa({ id: '5', lead_id: 'y', ultima: 'inbound' }),
      conversa({ id: '6', lead_id: 'z', instance_id: null })
    ]), { total: 3, instancias: 2, principal: 'b' })
  })
  it('sem ninguém esperando', () => {
    assert.deepEqual(resumirSemResposta([]), { total: 0, instancias: 0, principal: null })
  })
})
