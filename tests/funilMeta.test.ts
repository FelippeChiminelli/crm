import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { montarEtapas, type FunilComercial } from '../src/utils/funilComercial'
import {
  encontrarGargalo, fracaoDoMes, limparTaxas, mesesDaMeta, mesesDoHistorico, planejarMeta, type TaxasManuais
} from '../src/utils/funilMeta'

function mes(volumes: Partial<FunilComercial['volumes']>, resto: Partial<FunilComercial> = {}): FunilComercial {
  return {
    mes: '2026-11-01', ve_loja: true, conversas_prontas: true, simulacoes_configuradas: true, vendedores: [],
    volumes: { leads: 0, conversas: 0, simulacoes: 0, visitas_agendadas: 0, visitas: 0, vendas: 0, ...volumes },
    ...resto
  }
}
const necessarios = (vendas: number, historico: FunilComercial[], taxas?: TaxasManuais) =>
  planejarMeta(vendas, historico, taxas).map(e => e.necessario)
const origens = (historico: FunilComercial[]) => planejarMeta(10, historico).map(e => e.origem)

describe('planejarMeta', () => {
  it('sem histórico usa as taxas padrão: 20 vendas pedem 800 leads', () => {
    assert.deepEqual(necessarios(20, []), [800, 400, 200, 60, 20])
  })
  it('com histórico completo repete a proporção da loja', () => {
    const h = [mes({ leads: 500, conversas: 400, simulacoes: 100, visitas: 50, vendas: 10 })]
    assert.deepEqual(necessarios(30, h), [1500, 1200, 300, 150, 30])
    assert.deepEqual(origens(h), ['historico', 'historico', 'historico', 'historico', 'meta'])
  })
  it('etapa sem registro não distorce os leads', () => {
    const h = [mes({ leads: 2245, conversas: 2180, vendas: 30 })]
    assert.deepEqual(necessarios(30, h), [2245, 2180, 300, 90, 30])
    assert.deepEqual(origens(h), ['historico', 'historico', 'estimativa', 'estimativa', 'meta'])
  })
  it('conversas ainda calculando partem dos leads da loja', () => {
    const h = [mes({ leads: 2000, conversas: 10, vendas: 20 }, { conversas_prontas: false })]
    assert.deepEqual(necessarios(20, h).slice(0, 2), [2000, 1000])
  })
  it('poucas vendas não valem como histórico', () => {
    assert.deepEqual(necessarios(20, [mes({ leads: 900, conversas: 800, vendas: 4 })]), [800, 400, 200, 60, 20])
  })
  it('taxa do gestor recalcula a passagem e as etapas antes dela', () => {
    assert.deepEqual(necessarios(20, [], { vendas: 0.5 }), [533, 267, 133, 40, 20])
    const h = [mes({ leads: 500, conversas: 400, simulacoes: 100, visitas: 50, vendas: 10 })]
    assert.deepEqual(necessarios(10, h, { visitas: 0.25 }), [1000, 800, 200, 50, 10])
  })
})

describe('origem das taxas', () => {
  const taxas = (h: FunilComercial[], manuais?: TaxasManuais) => planejarMeta(10, h, manuais).map(e => e.origemTaxa)
  it('sem histórico todas são padrão', () => {
    assert.deepEqual(taxas([]), [null, 'padrao', 'padrao', 'padrao', 'padrao'])
  })
  it('só é histórico quando as duas etapas têm registro', () => {
    assert.deepEqual(taxas([mes({ leads: 500, conversas: 400, vendas: 10 })]), [null, 'historico', 'padrao', 'padrao', 'padrao'])
    const completo = mes({ leads: 500, conversas: 400, simulacoes: 100, visitas: 50, vendas: 10 })
    assert.deepEqual(taxas([completo]), [null, 'historico', 'historico', 'historico', 'historico'])
  })
  it('taxa do gestor prevalece', () => {
    assert.deepEqual(taxas([], { vendas: 0.5 }), [null, 'padrao', 'padrao', 'padrao', 'gestor'])
  })
})

describe('ritmo', () => {
  it('fração do mês em Brasília', () => {
    assert.equal(fracaoDoMes('2026-12-01', new Date('2026-12-28T12:00:00Z')), 28 / 31)
    assert.equal(fracaoDoMes('2027-01-01', new Date('2026-12-28T12:00:00Z')), 0)
    assert.equal(fracaoDoMes('2026-11-01', new Date('2026-12-28T12:00:00Z')), 1)
    assert.equal(fracaoDoMes('2026-12-01', new Date('2027-01-01T02:00:00Z')), 1)
  })
  const plano = planejarMeta(20, [])
  it('aponta a etapa mais atrasada', () => {
    const real = montarEtapas(mes({ leads: 400, conversas: 200, simulacoes: 40, visitas: 20, vendas: 5 }))
    assert.deepEqual(encontrarGargalo(plano, real, 0.5), { nome: 'Simulações', realizado: 40, esperado: 100 })
  })
  it('em empate vale a etapa mais próxima do início', () => {
    const real = montarEtapas(mes({ leads: 200, conversas: 100, simulacoes: 100, visitas: 30 }))
    assert.equal(encontrarGargalo(plano, real, 0.5)?.nome, 'Leads')
  })
  it('não aponta nada no ritmo, no futuro ou em etapa sem medição', () => {
    const noRitmo = mes({ leads: 400, conversas: 200, simulacoes: 95, visitas: 30 })
    assert.equal(encontrarGargalo(plano, montarEtapas(noRitmo), 0.5), null)
    assert.equal(encontrarGargalo(plano, montarEtapas(mes({})), 0), null)
    const semSimulacao = mes({ leads: 400, conversas: 200, visitas: 30 }, { simulacoes_configuradas: false })
    assert.equal(encontrarGargalo(plano, montarEtapas(semSimulacao), 0.5), null)
  })
})

describe('meses e taxas', () => {
  it('seletor atravessa o ano', () => {
    assert.deepEqual(mesesDaMeta('2026-12-01'), ['2026-11-01', '2026-12-01', '2027-01-01', '2027-02-01'])
  })
  it('meta futura usa os últimos meses fechados de verdade', () => {
    assert.deepEqual(mesesDoHistorico('2027-01-01', '2026-12-01'), ['2026-09-01', '2026-10-01', '2026-11-01'])
    assert.deepEqual(mesesDoHistorico('2026-11-01', '2026-12-01'), ['2026-08-01', '2026-09-01', '2026-10-01'])
  })
  it('descarta taxas inválidas', () => {
    assert.deepEqual(limparTaxas({ vendas: 0.4, visitas: 0, simulacoes: 2, conversas: 'x', outra: 0.5 }), { vendas: 0.4 })
    assert.deepEqual(limparTaxas(null), {})
  })
})
