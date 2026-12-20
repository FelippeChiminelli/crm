import type { Column, Content, TableCell } from 'pdfmake/interfaces'
import type { FiSimulacao, ResultadoSimulacao } from '../../types'
import { aprovadasPorParcela, linhasComparativo } from '../../utils/comparativo'
import { moeda, percentual } from '../../utils/formatacao'
import { resultadoDe } from '../../utils/situacao'
import { valorFinanciadoDoCard } from '../../utils/valorFinanciado'
import type { LogosPdf } from './logosBancos'

/** 'cliente' omite retorno, tabela, seguros, tarifas e as observações do banco; 'interna' mostra tudo. */
export type VersaoPdf = 'cliente' | 'interna'

export const COR = {
  texto: '#111827',
  suave: '#6b7280',
  borda: '#e5e7eb',
  verde: '#15803d',
  fundoVerde: '#f0fdf4',
  vermelho: '#b91c1c',
  fundo: '#f9fafb'
}

export function tituloSecao(texto: string, descricao?: string): Content {
  return {
    stack: [
      { text: texto, fontSize: 12, bold: true, color: COR.texto },
      ...(descricao ? [{ text: descricao, fontSize: 8, color: COR.suave }] : [])
    ],
    margin: [0, 0, 0, 6]
  }
}

/** Parcelas dos aprovados lado a lado, como o quadro da tela; só com dois ou mais bancos. */
export function comparativo(simulacoes: FiSimulacao[], nomeBanco: (codigo: string) => string, logos: LogosPdf): Content | null {
  const aprovadas = aprovadasPorParcela(simulacoes)
  if (aprovadas.length < 2) return null
  const tamanho = aprovadas.length > 6 ? 7 : 9
  const direita = { alignment: 'right' as const }

  const cabecalho: TableCell[] = [
    { text: 'Prazo', bold: true },
    ...aprovadas.map(({ simulacao }) => {
      const logo = logos[simulacao.banco]
      const nome = { text: nomeBanco(simulacao.banco), bold: true, ...direita }
      return logo ? { stack: [{ image: logo, fit: [48, 16] as [number, number], ...direita }, { ...nome, fontSize: 7 }] } : nome
    })
  ]
  const linhas: TableCell[][] = linhasComparativo(aprovadas).map(({ prazo, valores, menor }) => [
    { text: `${prazo}x`, bold: true },
    ...valores.map((valor) =>
      valor === null
        ? { text: '—', color: COR.suave, ...direita }
        : { text: moeda(valor), ...direita, ...(valor === menor ? { bold: true, color: COR.verde, fillColor: COR.fundoVerde } : {}) }
    )
  ])
  const taxas: TableCell[] = [
    { text: 'Taxa a.m.', color: COR.suave },
    ...aprovadas.map(({ resultado }) => ({ text: percentual(resultado.taxa_mensal), color: COR.suave, ...direita }))
  ]

  return {
    stack: [
      tituloSecao('Comparativo de parcelas', 'A menor parcela de cada prazo aparece em destaque.'),
      {
        table: { headerRows: 1, widths: [40, ...aprovadas.map(() => '*')], body: [cabecalho, ...linhas, taxas] },
        layout: 'lightHorizontalLines',
        fontSize: tamanho
      }
    ],
    margin: [0, 0, 0, 16]
  }
}

export function secaoBanco(simulacao: FiSimulacao, nome: string, versao: VersaoPdf, logo?: string): Content {
  const resultado = resultadoDe(simulacao)
  if (!resultado) return []
  const aprovado = resultado.status === 'aprovado'
  const corpo = aprovado ? corpoAprovado(resultado, versao, simulacao.banco) : corpoReprovado(resultado, versao)

  return {
    table: {
      widths: ['*'],
      body: [
        [{ columns: [marcaBanco(nome, logo), situacao(aprovado)], fillColor: COR.fundo }],
        [{ stack: corpo }]
      ]
    },
    layout: { hLineColor: () => COR.borda, vLineColor: () => COR.borda, paddingTop: () => 6, paddingBottom: () => 6 },
    unbreakable: true,
    margin: [0, 0, 0, 10]
  }
}

function marcaBanco(nome: string, logo?: string): Column {
  const texto = { text: nome, bold: true, fontSize: 11 }
  if (!logo) return texto
  return {
    columns: [
      { width: 'auto', stack: [{ image: logo, fit: [64, 20] }] },
      { ...texto, width: '*', margin: [6, 4, 0, 0] }
    ]
  }
}

function situacao(aprovado: boolean): Content {
  return {
    text: aprovado ? 'Aprovado' : 'Não aprovado',
    bold: true,
    alignment: 'right',
    color: aprovado ? COR.verde : COR.vermelho
  }
}

function corpoReprovado(resultado: ResultadoSimulacao, versao: VersaoPdf): Content[] {
  const motivo = versao === 'interna' && resultado.mensagem ? resultado.mensagem : 'O banco não aprovou o crédito nesta simulação.'
  return [{ text: motivo, color: COR.suave }]
}

function corpoAprovado(resultado: ResultadoSimulacao, versao: VersaoPdf, banco: string): Content[] {
  const blocos: Content[] = [{ columns: [parcelas(resultado), dados(resultado, versao, banco)], columnGap: 16 }]
  if (versao === 'interna') {
    const seguros = resultado.seguros ?? []
    const tarifas = resultado.tarifas ?? []
    if (seguros.length) {
      blocos.push(lista('Seguros', seguros.map((s) => [s.nome, `${moeda(s.parcela_mensal)}/mês`])))
    }
    if (tarifas.length) {
      blocos.push(lista('Tarifas', tarifas.map((t) => [t.nome, moeda(t.valor)])))
    }
  }
  if (versao === 'interna' && resultado.mensagem) {
    blocos.push({ text: resultado.mensagem, fontSize: 8, color: COR.suave, margin: [0, 6, 0, 0] })
  }
  return blocos
}

function parcelas(resultado: ResultadoSimulacao): Column {
  const ordenadas = [...(resultado.parcelas ?? [])].sort((a, b) => b.prazo - a.prazo)
  if (ordenadas.length === 0) {
    return { width: 170, text: 'O banco não informou parcelas.', fontSize: 8, color: COR.suave }
  }
  const avaliar = ordenadas.some((p) => p.situacao === 'avaliar')
  return {
    width: 170,
    stack: [
      { text: 'Opções de parcelas', bold: true, margin: [0, 0, 0, 3] },
      {
        table: {
          widths: [40, '*'],
          body: ordenadas.map((p) => [
            { text: `${p.prazo}x`, bold: true },
            { text: `${moeda(p.valor)}${p.situacao === 'avaliar' ? ' *' : ''}`, alignment: 'right' }
          ])
        },
        layout: 'lightHorizontalLines'
      },
      ...(avaliar ? [{ text: '* Em avaliação pelo banco.', fontSize: 7, color: COR.suave, margin: [0, 2, 0, 0] }] : [])
    ] as Content[]
  }
}

function dados(resultado: ResultadoSimulacao, versao: VersaoPdf, banco: string): Column {
  const taxa = faixa(resultado.taxa_mensal, resultado.taxa_anual)
  const cet = faixa(resultado.cet_mensal, resultado.cet_anual)
  const itens: [string, string][] = [
    ['Entrada', moeda(resultado.entrada)],
    ['Valor financiado', moeda(valorFinanciadoDoCard(banco, resultado, resultado.valor_veiculo, resultado.entrada))]
  ]
  if (taxa) itens.push(['Taxa', taxa])
  if (cet) itens.push(['CET', cet])
  if (resultado.primeiro_vencimento) itens.push(['1º vencimento', resultado.primeiro_vencimento])
  if (versao === 'interna') {
    itens.push(['Tabela', resultado.tabela_comercial ?? '—'], ['Retorno', resultado.retorno ?? '—'])
  }
  return {
    width: '*',
    table: { widths: [80, '*'], body: itens.map(([rotulo, valor]) => [{ text: rotulo, color: COR.suave }, valor]) },
    layout: 'noBorders'
  }
}

/** Sem taxa o texto virava "— a.m. · — a.a.", que no PDF do cliente parece campo quebrado. */
function faixa(mensal: string | null, anual: string | null): string | null {
  if (!mensal && !anual) return null
  return `${percentual(mensal)} a.m. · ${percentual(anual)} a.a.`
}

function lista(titulo: string, itens: [string, string][]): Content {
  return {
    stack: [
      { text: titulo, bold: true, margin: [0, 6, 0, 2] },
      {
        table: { widths: ['*', 'auto'], body: itens.map(([nome, valor]) => [nome, { text: valor, alignment: 'right' }]) },
        layout: 'noBorders'
      }
    ]
  }
}
