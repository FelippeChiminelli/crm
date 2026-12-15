import { format } from 'date-fns'
import type { Content, TDocumentDefinitions } from 'pdfmake/interfaces'
import auctaLogoSvg from '../../../../assets/logo-principal-login.svg?raw'
import { loadPdfMake } from '../../../../utils/pdfMake'
import type { FiSimulacao } from '../../types'
import { ordenarResultados } from '../../utils/comparativo'
import { mascararCpf } from '../../utils/formatacao'
import { itensResumo } from '../../utils/resumoNegociacao'
import { COR, comparativo, secaoBanco, tituloSecao, type VersaoPdf } from './blocosBancos'
import { carregarLogos, type LogosPdf } from './logosBancos'

export interface DadosPdfSimulacao {
  simulacoes: FiSimulacao[]
  nomeBanco: (codigo: string) => string
  empresaNome: string | null
  cliente: string
  versao: VersaoPdf
}

const AVISO =
  'Simulação sem valor de proposta: aprovação, taxas e parcelas dependem da análise de crédito e das condições de cada banco ' +
  'no momento da contratação e podem mudar sem aviso.'

export async function exportarSimulacaoPdf(dados: DadosPdfSimulacao): Promise<void> {
  const [pdfMake, logos] = await Promise.all([loadPdfMake(), carregarLogos(dados.simulacoes.map((s) => s.banco))])
  await pdfMake.createPdf(montarDocumento(dados, logos)).download(nomeArquivo(dados.cliente, dados.versao))
}

export function montarDocumento(dados: DadosPdfSimulacao, logos: LogosPdf = {}): TDocumentDefinitions {
  return {
    pageSize: 'A4',
    pageMargins: [36, 36, 36, 48],
    defaultStyle: { font: 'Times', fontSize: 9, color: COR.texto },
    info: { title: `Simulação de financiamento - ${dados.cliente}` },
    content: [
      cabecalho(dados),
      cliente(dados),
      comparativo(dados.simulacoes, dados.nomeBanco, logos) ?? [],
      tituloSecao('Resultados por banco'),
      ...ordenarResultados(dados.simulacoes).map((s) => secaoBanco(s, dados.nomeBanco(s.banco), dados.versao, logos[s.banco])),
      { text: AVISO, fontSize: 7, italics: true, color: COR.suave, margin: [0, 8, 0, 0] }
    ],
    footer: (pagina: number, total: number): Content => ({
      columns: [
        { columns: [{ text: 'Gerado com', fontSize: 7, color: COR.suave, width: 'auto', margin: [0, 3, 4, 0] }, { svg: auctaLogoSvg, width: 40 }] },
        { text: `Página ${pagina} de ${total}`, alignment: 'right', fontSize: 7, color: COR.suave, margin: [0, 3, 0, 0] }
      ],
      margin: [36, 16, 36, 0]
    })
  }
}

function cabecalho({ empresaNome, simulacoes, versao }: DadosPdfSimulacao): Content {
  const simuladaEm = simulacoes[0] ? format(new Date(simulacoes[0].created_at), "dd/MM/yyyy 'às' HH:mm") : ''
  return {
    columns: [
      {
        stack: [
          { text: empresaNome ?? '', fontSize: 16, bold: true },
          { text: 'Simulação de financiamento', fontSize: 11, color: COR.suave }
        ]
      },
      {
        stack: [
          { text: `Simulada em ${simuladaEm}`, color: COR.suave },
          ...(versao === 'interna' ? [{ text: 'Versão interna da loja', bold: true, color: COR.vermelho }] : [])
        ],
        alignment: 'right',
        width: 'auto'
      }
    ],
    margin: [0, 0, 0, 14]
  }
}

function cliente({ simulacoes, cliente: nome }: DadosPdfSimulacao): Content {
  const cpf = simulacoes[0]?.entrada.negociacao.cpf
  const itens = [
    { rotulo: 'Cliente', valor: nome },
    ...(cpf ? [{ rotulo: 'CPF', valor: mascararCpf(cpf) }] : []),
    ...itensResumo(simulacoes)
  ]
  return {
    table: {
      widths: ['*', '*', '*'],
      body: linhasDeTres(itens.map(({ rotulo, valor }) => ({ stack: [{ text: rotulo, fontSize: 7, color: COR.suave }, { text: valor, bold: true }] })))
    },
    layout: { hLineColor: () => COR.borda, vLineColor: () => COR.borda, paddingTop: () => 5, paddingBottom: () => 5 },
    margin: [0, 0, 0, 16]
  }
}

function linhasDeTres(celulas: Content[]): Content[][] {
  const linhas: Content[][] = []
  for (let i = 0; i < celulas.length; i += 3) {
    const linha = celulas.slice(i, i + 3)
    while (linha.length < 3) linha.push('')
    linhas.push(linha)
  }
  return linhas
}

function nomeArquivo(cliente: string, versao: VersaoPdf): string {
  const base = cliente
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase()
  const modelo = versao === 'interna' ? 'loja' : 'cliente'
  return `simulacao-${modelo}-${base || 'cliente'}-${format(new Date(), 'yyyyMMdd-HHmm')}.pdf`
}
