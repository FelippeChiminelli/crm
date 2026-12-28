import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { Task, TaskType } from '../src/types'
import { dataDaVisita, hojeLocal, tituloVisita, visitaPrecisaConfirmar } from '../src/utils/visita'

const tipoVisita = { sistema: 'visita' } as TaskType
const agora = new Date('2026-12-28T18:00:00Z') // 15h em Brasília

function tarefa(campos: Partial<Task>): Task {
  return { status: 'pendente', due_date: '2026-12-28T00:00:00+00:00', due_time: '14:00:00', task_type: tipoVisita, ...campos } as Task
}

describe('visitaPrecisaConfirmar', () => {
  it('pede confirmação depois do horário', () => {
    assert.equal(visitaPrecisaConfirmar(tarefa({}), agora), true)
    assert.equal(visitaPrecisaConfirmar(tarefa({ status: 'atrasada' }), agora), true)
  })
  it('não pede antes do horário', () => {
    assert.equal(visitaPrecisaConfirmar(tarefa({ due_time: '16:00:00' }), agora), false)
  })
  it('sem horário, só pede no dia seguinte', () => {
    assert.equal(visitaPrecisaConfirmar(tarefa({ due_time: undefined }), agora), false)
    assert.equal(visitaPrecisaConfirmar(tarefa({ due_time: undefined, due_date: '2026-12-27' }), agora), true)
  })
  it('ignora visita encerrada e outros tipos de tarefa', () => {
    assert.equal(visitaPrecisaConfirmar(tarefa({ status: 'concluida' }), agora), false)
    assert.equal(visitaPrecisaConfirmar(tarefa({ status: 'cancelada' }), agora), false)
    assert.equal(visitaPrecisaConfirmar(tarefa({ task_type: undefined }), agora), false)
  })
})

describe('datas da visita', () => {
  it('usa o dia de Brasília, não o de UTC', () => {
    assert.equal(hojeLocal(new Date('2027-01-01T01:00:00Z')), '2026-12-31')
  })
  it('mantém o dia agendado quando ele já passou', () => {
    assert.equal(dataDaVisita('2026-11-30T00:00:00+00:00', '2026-12-28'), '2026-11-30')
  })
  it('usa hoje se o cliente veio antes ou não havia data', () => {
    assert.equal(dataDaVisita('2027-01-05', '2026-12-28'), '2026-12-28')
    assert.equal(dataDaVisita(null, '2026-12-28'), '2026-12-28')
  })
  it('monta o título', () => {
    assert.equal(tituloVisita(' Ana '), 'Visita - Ana')
    assert.equal(tituloVisita(''), 'Visita - Cliente')
  })
})
