import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { DEFAULT_BUSINESS_HOURS } from '../src/components/empresa/automations/conditions/scheduleWindow'
import { getActionsIssues, getConditionIssues } from '../src/components/empresa/automations/validation'

const problemas = (condition: Record<string, unknown>) => getConditionIssues({
  name: 'x', event_type: 'lead_not_contacted',
  condition: { wait_minutes: 60, max_swaps: 1, schedule_window: DEFAULT_BUSINESS_HOURS, ...condition }
}).length

describe('vendedor não iniciou a conversa', () => {
  it('aceita a configuração sugerida', () => assert.equal(problemas({}), 0))
  it('recusa prazo, trocas ou horário inválidos', () => {
    for (const c of [{ wait_minutes: undefined }, { wait_minutes: 0 }, { max_swaps: 0 }, { schedule_window: undefined },
      { schedule_window: { ...DEFAULT_BUSINESS_HOURS, days: [] } }]) assert.equal(problemas(c), 1, JSON.stringify(c))
  })
  it('só aceita o rodízio, uma vez', () => {
    const rodizio = { type: 'assign_round_robin' }
    assert.equal(getActionsIssues([rodizio], 'lead_not_contacted').length, 0)
    assert.equal(getActionsIssues([rodizio, rodizio], 'lead_not_contacted').length, 1)
    assert.equal(getActionsIssues([{ type: 'mark_as_sold' }], 'lead_not_contacted').length, 1)
    assert.equal(getActionsIssues([{ type: 'mark_as_sold' }], 'lead_created').length, 0)
  })
})
