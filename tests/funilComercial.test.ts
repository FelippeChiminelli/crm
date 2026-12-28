import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { comparecimento, formatarTaxa, mesesDoFunil, montarEtapas, type FunilComercial } from '../src/utils/funilComercial'

function funil(volumes: Partial<FunilComercial['volumes']> = {}, resto: Partial<FunilComercial> = {}): FunilComercial {
  return {
    mes: '2026-12-01',
    ve_loja: true,
    volumes: { leads: 800, conversas: 400, simulacoes: 200, visitas_agendadas: 80, visitas: 60, vendas: 20, ...volumes },
    conversas_prontas: true,
    simulacoes_configuradas: true,
    vendedores: [],
    ...resto
  }
}
const taxas = (f: FunilComercial) => montarEtapas(f).map(e => e.taxa)

describe('montarEtapas', () => {
  it('calcula cada taxa sobre a etapa anterior', () => {
    assert.deepEqual(taxas(funil()), [null, 0.5, 0.5, 0.3, 20 / 60])
  })
  it('aceita taxa acima de 100%', () => {
    assert.equal(taxas(funil({ leads: 100, conversas: 150 }))[1], 1.5)
  })
  it('não divide por zero', () => {
    assert.equal(taxas(funil({ visitas: 0 }))[4], null)
  })
  it('etapa não configurada anula a taxa dela e a da seguinte', () => {
    const f = funil({ simulacoes: 0 }, { simulacoes_configuradas: false })
    assert.equal(montarEtapas(f)[2].situacao, 'nao_configurada')
    assert.deepEqual(taxas(f), [null, 0.5, null, null, 20 / 60])
  })
  it('com registro no mês a etapa vale mesmo sem configuração', () => {
    assert.equal(montarEtapas(funil({ simulacoes: 1 }, { simulacoes_configuradas: false }))[2].situacao, 'ok')
  })
  it('visitas sem registro mostram zero, sem exigir marcação', () => {
    assert.equal(montarEtapas(funil({ visitas: 0 }))[3].situacao, 'ok')
    assert.equal(taxas(funil({ visitas: 0 }))[3], 0)
  })
  it('conversas incompletas não viram taxa', () => {
    const f = funil({}, { conversas_prontas: false })
    assert.equal(montarEtapas(f)[1].situacao, 'calculando')
    assert.deepEqual(taxas(f).slice(1, 3), [null, null])
  })
})

describe('comparecimento', () => {
  it('divide realizadas por agendadas', () => assert.equal(comparecimento(funil().volumes), 0.75))
  it('é nulo com agendadas ainda sem confirmação', () => assert.equal(comparecimento(funil({ visitas: 0 }).volumes), null))
  it('é nulo sem agendadas', () => assert.equal(comparecimento(funil({ visitas: 0, visitas_agendadas: 0 }).volumes), null))
})

describe('formatarTaxa', () => {
  it('formata em português', () => {
    assert.equal(formatarTaxa(1 / 3), '33%')
    assert.equal(formatarTaxa(0.0123), '1,2%')
    assert.equal(formatarTaxa(1.5), '150%')
    assert.equal(formatarTaxa(0), '0%')
    assert.equal(formatarTaxa(null), '—')
  })
})

describe('mesesDoFunil', () => {
  it('lista 6 meses e atravessa o ano', () => {
    const meses = mesesDoFunil(new Date('2026-02-10T12:00:00Z'))
    assert.deepEqual(meses.map(m => m.valor), ['2026-02-01', '2026-01-01', '2025-12-01', '2025-11-01', '2025-10-01', '2025-09-01'])
    assert.equal(meses[0].nome, 'Fevereiro de 2026')
  })
  it('usa o fuso de Brasília na virada do mês', () => {
    assert.equal(mesesDoFunil(new Date('2027-01-01T02:00:00Z'))[0].valor, '2026-12-01')
  })
})
