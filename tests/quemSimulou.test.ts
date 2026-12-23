import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { FiSimulacao } from '../src/features/fi/types'
import { mesclarSimulacaoAoVivo, nomeQuemSimulou, rotuloResponsavelLead } from '../src/features/fi/utils/quemSimulou'

const base = {
  id: 'sim-1',
  lote_id: 'lote-1',
  lead_id: 'lead-1',
  banco: '033',
  status: 'concluida',
  entrada: { negociacao: { cpf: '', placa: '', valor_veiculo: '' } },
  resultado: null,
  erro: null,
  erro_tipo: null,
  iniciado_em: null,
  concluido_em: null,
  created_at: '2026-12-23T12:00:00Z'
} as FiSimulacao

describe('nomeQuemSimulou', () => {
  it('mostra o nome de quem fez a simulação', () => {
    assert.equal(nomeQuemSimulou({ ...base, profiles: { full_name: 'Ana Souza' } }), 'Ana Souza')
  })

  it('mostra um traço quando o nome não veio', () => {
    assert.equal(nomeQuemSimulou(base), '—')
    assert.equal(nomeQuemSimulou({ ...base, profiles: { full_name: '  ' } }), '—')
  })
})

describe('rotuloResponsavelLead', () => {
  it('mostra responsável e lead com rótulo', () => {
    const simulacao = { ...base, leads: { name: 'Cliente Teste' }, profiles: { full_name: 'Ana Souza' } }
    assert.equal(rotuloResponsavelLead(simulacao, true), 'responsável: Ana Souza - lead: Cliente Teste')
  })

  it('omite o lead quando a tela já é do lead', () => {
    const simulacao = { ...base, leads: { name: 'Cliente Teste' }, profiles: { full_name: 'Ana Souza' } }
    assert.equal(rotuloResponsavelLead(simulacao, false), 'responsável: Ana Souza')
  })
})

describe('mesclarSimulacaoAoVivo', () => {
  it('mantém o nome de quem simulou quando o evento ao vivo não traz o perfil', () => {
    const anterior = { ...base, leads: { name: 'Cliente' }, profiles: { full_name: 'Ana Souza' } }
    const evento = { ...base, status: 'processando' as const }
    const mesclada = mesclarSimulacaoAoVivo(anterior, evento)
    assert.equal(mesclada.status, 'processando')
    assert.equal(mesclada.leads?.name, 'Cliente')
    assert.equal(nomeQuemSimulou(mesclada), 'Ana Souza')
  })
})
