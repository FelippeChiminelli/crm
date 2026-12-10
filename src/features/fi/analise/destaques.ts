import { parseLocalDateString } from '../../../utils/dateHelpers'
import { diaCurto, formatarTaxa, taxaAprovacao } from './periodos'
import type { AnaliseFi } from './tipos'

export interface Destaque {
  tipo: 'bom' | 'alerta' | 'info'
  texto: string
}

// Abaixo disso a taxa de um banco ainda é sorte, não tendência.
const MINIMO_RESPOSTAS = 3
const MINIMO_ERROS = 3
export const PROPORCAO_ERROS_ALERTA = 0.3

function melhorBanco({ por_banco }: AnaliseFi): Destaque | null {
  const candidatos = por_banco
    .filter((b) => b.aprovadas + b.reprovadas >= MINIMO_RESPOSTAS)
    .map((b) => ({ nome: b.nome, taxa: taxaAprovacao(b.aprovadas, b.reprovadas) ?? 0 }))
    .sort((a, b) => b.taxa - a.taxa)
  const melhor = candidatos[0]
  return melhor ? { tipo: 'bom', texto: `${melhor.nome} foi o banco que mais aprovou: ${formatarTaxa(melhor.taxa)} das respostas.` } : null
}

function bancoComErros({ por_banco }: AnaliseFi): Destaque | null {
  const pior = por_banco
    .filter((b) => b.erros >= MINIMO_ERROS && b.erros / b.simulacoes >= PROPORCAO_ERROS_ALERTA)
    .sort((a, b) => b.erros - a.erros)[0]
  return pior
    ? { tipo: 'alerta', texto: `${pior.nome} não respondeu em ${pior.erros} de ${pior.simulacoes} simulações. Vale conferir a credencial e a conexão.` }
    : null
}

function diaMaisMovimentado({ por_dia }: AnaliseFi): Destaque | null {
  if (por_dia.length < 2) return null
  const pico = [...por_dia].sort((a, b) => b.total - a.total)[0]
  if (!pico || pico.total === 0) return null
  const semana = parseLocalDateString(pico.dia).toLocaleDateString('pt-BR', { weekday: 'long' })
  return { tipo: 'info', texto: `O dia mais movimentado foi ${semana} (${diaCurto(pico.dia)}), com ${pico.total} simulações.` }
}

function clientesSemAprovacao({ clientes }: AnaliseFi): Destaque | null {
  const faltam = clientes.total - clientes.aprovados
  if (faltam <= 0) return null
  const plural = faltam === 1 ? 'cliente ainda não teve' : 'clientes ainda não tiveram'
  return { tipo: 'alerta', texto: `${faltam} ${plural} nenhum banco aprovado. Uma nova simulação com mais entrada pode ajudar.` }
}

/** Frases curtas tiradas dos números do período, na ordem em que aparecem na tela. */
export function gerarDestaques(analise: AnaliseFi): Destaque[] {
  return [melhorBanco, bancoComErros, clientesSemAprovacao, diaMaisMovimentado]
    .map((regra) => regra(analise))
    .filter((d): d is Destaque => d !== null)
}
